import { Body, Controller, Get, Patch, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface.js';
import type { UploadedFile as UploadedFilePayload } from '../uploads/interfaces/uploaded-file.interface.js';
import { UsersService } from './users.service.js';
import { UpdateCurrentUserDto } from './dto/update-current-user.dto.js';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  public constructor(private readonly usersService: UsersService) {}

  @Get('me')
  public getCurrentUser(@Req() request: AuthenticatedRequest) {
    return this.usersService.getById(request.user.sub);
  }

  @Patch('me')
  @UseInterceptors(FileInterceptor('avatar', { limits: { fileSize: 10 * 1024 * 1024 } }))
  public updateCurrentUser(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateCurrentUserDto,
    @UploadedFile() avatar?: UploadedFilePayload,
  ) {
    return this.usersService.updateCurrentUser(request.user.sub, dto, avatar);
  }
}
