import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SavedFile } from './interfaces/saved-file.interface.js';
import type { UploadedFile } from './interfaces/uploaded-file.interface.js';
import { decodeUploadFileName } from './utils/decode-upload-filename.js';

const resolveServerRoot = (): string => {
  const currentFilePath = fileURLToPath(import.meta.url);
  const normalizedPath = path.normalize(currentFilePath);
  const distSourceMarker = `${path.sep}dist${path.sep}src${path.sep}`;
  const sourceMarker = `${path.sep}src${path.sep}`;

  const distSourceIndex = normalizedPath.indexOf(distSourceMarker);
  if (distSourceIndex >= 0) {
    return normalizedPath.slice(0, distSourceIndex);
  }

  const sourceIndex = normalizedPath.indexOf(sourceMarker);
  if (sourceIndex >= 0) {
    return normalizedPath.slice(0, sourceIndex);
  }

  return path.dirname(normalizedPath);
};

@Injectable()
export class UploadsService {
  public constructor(
    private readonly configService: ConfigService,
    private readonly prismaService: PrismaService,
  ) {}

  private resolveUploadDir(targetPath: string): string {
    if (path.isAbsolute(targetPath)) {
      return targetPath;
    }

    return path.resolve(resolveServerRoot(), targetPath);
  }

  public async saveFile(file: UploadedFile) {
    const savedFile = await this.writeUpload(file);
    return this.prismaService.attachment.create({
      data: {
        fileName: savedFile.fileName,
        mimeType: savedFile.mimeType,
        size: savedFile.size,
        storagePath: savedFile.storagePath,
        publicUrl: savedFile.publicUrl,
      },
    });
  }

  public async savePublicFile(file: UploadedFile): Promise<SavedFile> {
    return this.writeUpload(file);
  }

  private async writeUpload(file: UploadedFile): Promise<SavedFile> {
    const uploadDir = this.configService.get<string>('UPLOAD_DIR', 'uploads');
    const absoluteUploadDir = this.resolveUploadDir(uploadDir);
    await mkdir(absoluteUploadDir, { recursive: true });

    const originalFileName = decodeUploadFileName(file.originalname);
    const extension = path.extname(originalFileName);
    const fileName = `${randomUUID()}${extension}`;
    const targetPath = path.join(absoluteUploadDir, fileName);

    await writeFile(targetPath, file.buffer);

    return {
      fileName: originalFileName,
      mimeType: file.mimetype,
      size: file.size,
      storagePath: targetPath,
      publicUrl: `/uploads/${fileName}`,
    };
  }
}
