import { Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { UploadedFile as UploadedFilePayload } from './interfaces/uploaded-file.interface.js';
import { UploadsService } from './uploads.service.js';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  public constructor(private readonly uploadsService: UploadsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  public upload(@UploadedFile() file: UploadedFilePayload) {
    return this.uploadsService.saveFile(file);
  }
}
