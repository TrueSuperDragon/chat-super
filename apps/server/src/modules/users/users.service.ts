import {BadRequestException, Injectable, NotFoundException} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {PrismaService} from '../prisma/prisma.service.js';
import {UploadsService} from '../uploads/uploads.service.js';
import type {UploadedFile} from '../uploads/interfaces/uploaded-file.interface.js';
import {UpdateCurrentUserDto} from './dto/update-current-user.dto.js';

const currentUserSelect = {
    id: true,
    loginId: true,
    username: true,
    displayName: true,
    slogan: true,
    avatarUrl: true,
    createdAt: true,
} satisfies Prisma.UserSelect;

type CurrentUserPayload = Prisma.UserGetPayload<{ select: typeof currentUserSelect }>;

@Injectable()
export class UsersService {
    public constructor(
        private readonly prismaService: PrismaService,
        private readonly uploadsService: UploadsService,
    ) {
    }

    public async getById(userId: string) {
        const dtoUser = await this.prismaService.user.findUnique({
            where: {id: userId},
            select: currentUserSelect,
        });

        return dtoUser ? this.mapCurrentUser(dtoUser) : null;
    }

    public async updateCurrentUser(userId: string, dto: UpdateCurrentUserDto, avatar?: UploadedFile) {
        const existingUser = await this.prismaService.user.findUnique({
            where: {id: userId},
            select: currentUserSelect,
        });

        if (!existingUser) {
            throw new NotFoundException('用户不存在');
        }

        const nextDisplayName = dto.displayName?.trim() ?? existingUser.displayName;
        if (!nextDisplayName) {
            throw new BadRequestException('昵称不能为空');
        }
        const nextSlogan = dto.slogan?.trim() ?? existingUser.slogan ?? null;

        let avatarUrl = existingUser.avatarUrl;
        if (avatar) {
            avatarUrl = (await this.uploadsService.savePublicFile(avatar)).publicUrl;
        }

        const updatedUser = await this.prismaService.user.update({
            where: {id: userId},
            data: {
                displayName: nextDisplayName,
                slogan: nextSlogan || null,
                avatarUrl,
            },
            select: currentUserSelect,
        });

        return this.mapCurrentUser(updatedUser);
    }

    private mapCurrentUser(user: CurrentUserPayload) {
        return {
            id: user.id,
            loginId: user.loginId,
            username: user.username,
            displayName: user.displayName,
            slogan: user.slogan ?? null,
            avatarUrl: user.avatarUrl,
            joinTime: user.createdAt.toISOString(),
        };
    }
}
