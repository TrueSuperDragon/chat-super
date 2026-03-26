import { BadRequestException, Body, Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import type { UploadedFile as UploadedFilePayload } from '../uploads/interfaces/uploaded-file.interface.js';

@Controller('auth')
export class AuthController {
  public constructor(private readonly authService: AuthService) {}

  @Post('login')
  public login(@Body() loginDto: LoginDto) {
    const loginId = loginDto.loginId?.trim() || loginDto.username?.trim();
    if (!loginId) {
      throw new BadRequestException('请输入登录账号');
    }

    return this.authService.login(loginId, loginDto.password);
  }

  @Post('register')
  @UseInterceptors(FileInterceptor('avatar', { limits: { fileSize: 10 * 1024 * 1024 } }))
  public register(@Body() registerDto: RegisterDto, @UploadedFile() avatar?: UploadedFilePayload) {
    return this.authService.register(registerDto, avatar);
  }

  @Post('refresh')
  public refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refresh(refreshTokenDto.refreshToken);
  }
}
