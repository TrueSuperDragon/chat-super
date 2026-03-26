import {BadRequestException, Injectable, UnauthorizedException} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {JwtService} from '@nestjs/jwt';
import argon2 from 'argon2';
import {ConversationsService} from '../conversations/conversations.service.js';
import {PrismaService} from '../prisma/prisma.service.js';
import {UploadsService} from '../uploads/uploads.service.js';
import type {UploadedFile} from '../uploads/interfaces/uploaded-file.interface.js';
import {RegisterDto} from './dto/register.dto.js';
import type {JwtPayload} from './interfaces/jwt-payload.interface.js';
import {isPasswordValid, PASSWORD_VALIDATION_MESSAGE} from './password-policy.js';

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
    user: {
        id: string;
        loginId: string;
        username: string;
        displayName: string;
        slogan: string | null;
        avatarUrl: string | null;
        joinTime: Date;
    };
}

@Injectable()
export class AuthService {
    public constructor(
        private readonly prismaService: PrismaService,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
        private readonly conversationsService: ConversationsService,
        private readonly uploadsService: UploadsService,
    ) {
    }

    public async login(loginId: string, password: string): Promise<AuthResponse> {
        const user = await this.prismaService.user.findUnique({
            where: {loginId},
        });

        if (!user) {
            throw new UnauthorizedException('登录账号或密码错误');
        }

        const isPasswordValid = await argon2.verify(user.passwordHash, password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('登录账号或密码错误');
        }

        const tokens = await this.generateTokens({
            sub: user.id,
            username: user.username,
        });

        return {
            ...tokens,
            user: {
                id: user.id,
                loginId: user.loginId,
                username: user.username,
                displayName: user.displayName,
                slogan: user.slogan,
                avatarUrl: user.avatarUrl,
                joinTime: user.createdAt
            },
        };
    }

    public async register(registerDto: RegisterDto, avatar?: UploadedFile): Promise<AuthResponse> {
        const inviteCode = registerDto.inviteCode.trim();
        const allowedInviteCode = this.configService.get<string>('INVITE_REGISTER_CODE', 'ACTIVE');

        if (!isPasswordValid(registerDto.password)) {
            throw new BadRequestException(PASSWORD_VALIDATION_MESSAGE);
        }

        if (inviteCode !== allowedInviteCode) {
            throw new BadRequestException('邀请码无效');
        }

        let avatarUrl: string | null = null;
        if (avatar) {
            avatarUrl = (await this.uploadsService.savePublicFile(avatar)).publicUrl;
        }

        const loginId = registerDto.loginId.trim();
        const existingLoginId = await this.prismaService.user.findUnique({
            where: {loginId},
            select: {id: true},
        });
        if (existingLoginId) {
            throw new BadRequestException('登录账号已被占用');
        }

        const username = await this.generateUsername();
        const passwordHash = await argon2.hash(registerDto.password);

        const user = await this.prismaService.user.create({
            data: {
                loginId,
                username,
                displayName: registerDto.displayName.trim(),
                passwordHash,
                avatarUrl,
            },
        });

        await this.conversationsService.ensureLobbyMembership(user.id);

        const tokens = await this.generateTokens({
            sub: user.id,
            username: user.username,
        });

        return {
            ...tokens,
            user: {
                id: user.id,
                loginId: user.loginId,
                username: user.username,
                displayName: user.displayName,
                slogan: user.slogan,
                avatarUrl: user.avatarUrl,
                joinTime: user.createdAt,
            },
        };
    }

    public async refresh(refreshToken: string): Promise<AuthTokens> {
        try {
            const payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
                secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
            });
            return this.generateTokens({
                sub: payload.sub,
                username: payload.username,
            });
        } catch {
            throw new UnauthorizedException('刷新令牌无效');
        }
    }

    public async validateSocketToken(token: string): Promise<JwtPayload> {
        try {
            return await this.jwtService.verifyAsync<JwtPayload>(token, {
                secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
            });
        } catch {
            throw new UnauthorizedException('无效的访问令牌');
        }
    }

    private async generateTokens(payload: JwtPayload): Promise<AuthTokens> {
        const accessExpiresIn = this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');
        const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');
        const accessToken = await this.jwtService.signAsync(payload, {
            secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
            expiresIn: accessExpiresIn as never,
        });
        const refreshToken = await this.jwtService.signAsync(payload, {
            secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
            expiresIn: refreshExpiresIn as never,
        });

        return {
            accessToken,
            refreshToken,
        };
    }

    private async generateUsername(): Promise<string> {
        for (let attempt = 0; attempt < 10; attempt += 1) {
            const suffix = Math.random().toString().slice(2, 8);
            const username = `chat${suffix}`;
            const existingUser = await this.prismaService.user.findUnique({
                where: {username},
                select: {id: true},
            });
            if (!existingUser) {
                return username;
            }
        }

        throw new BadRequestException('账号生成失败，请稍后重试');
    }
}
