import { BadRequestException } from '@nestjs/common';
import path from 'node:path';
import type { UploadedFile } from './interfaces/uploaded-file.interface.js';
import { decodeUploadFileName } from './utils/decode-upload-filename.js';

interface UploadPolicy {
  readonly canonicalMimeType: string;
  readonly extensions: readonly string[];
  readonly mimeTypes: readonly string[];
  readonly allowInline: boolean;
  readonly storageExtension: string;
}

interface ResolvedUploadPolicy {
  readonly fileName: string;
  readonly mimeType: string;
  readonly storageExtension: string;
}

const GENERIC_BINARY_MIME_TYPES = new Set<string>(['application/octet-stream', 'binary/octet-stream']);

const UPLOAD_POLICIES: readonly UploadPolicy[] = [
  {
    canonicalMimeType: 'image/jpeg',
    extensions: ['jpg', 'jpeg'],
    mimeTypes: ['image/jpeg', 'image/pjpeg'],
    allowInline: true,
    storageExtension: '.jpg',
  },
  {
    canonicalMimeType: 'image/png',
    extensions: ['png'],
    mimeTypes: ['image/png'],
    allowInline: true,
    storageExtension: '.png',
  },
  {
    canonicalMimeType: 'image/gif',
    extensions: ['gif'],
    mimeTypes: ['image/gif'],
    allowInline: true,
    storageExtension: '.gif',
  },
  {
    canonicalMimeType: 'image/webp',
    extensions: ['webp'],
    mimeTypes: ['image/webp'],
    allowInline: true,
    storageExtension: '.webp',
  },
  {
    canonicalMimeType: 'audio/mpeg',
    extensions: ['mp3'],
    mimeTypes: ['audio/mpeg', 'audio/mp3'],
    allowInline: true,
    storageExtension: '.mp3',
  },
  {
    canonicalMimeType: 'audio/wav',
    extensions: ['wav'],
    mimeTypes: ['audio/wav', 'audio/x-wav', 'audio/wave'],
    allowInline: true,
    storageExtension: '.wav',
  },
  {
    canonicalMimeType: 'audio/ogg',
    extensions: ['ogg'],
    mimeTypes: ['audio/ogg'],
    allowInline: true,
    storageExtension: '.ogg',
  },
  {
    canonicalMimeType: 'audio/mp4',
    extensions: ['m4a'],
    mimeTypes: ['audio/mp4', 'audio/x-m4a'],
    allowInline: true,
    storageExtension: '.m4a',
  },
  {
    canonicalMimeType: 'video/mp4',
    extensions: ['mp4'],
    mimeTypes: ['video/mp4'],
    allowInline: true,
    storageExtension: '.mp4',
  },
  {
    canonicalMimeType: 'video/webm',
    extensions: ['webm'],
    mimeTypes: ['video/webm'],
    allowInline: true,
    storageExtension: '.webm',
  },
  {
    canonicalMimeType: 'application/pdf',
    extensions: ['pdf'],
    mimeTypes: ['application/pdf'],
    allowInline: true,
    storageExtension: '.pdf',
  },
  {
    canonicalMimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    extensions: ['docx'],
    mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    allowInline: true,
    storageExtension: '.docx',
  },
  {
    canonicalMimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    extensions: ['xlsx'],
    mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    allowInline: true,
    storageExtension: '.xlsx',
  },
  {
    canonicalMimeType: 'text/plain',
    extensions: ['txt', 'log'],
    mimeTypes: ['text/plain'],
    allowInline: true,
    storageExtension: '.txt',
  },
  {
    canonicalMimeType: 'text/markdown',
    extensions: ['md', 'markdown'],
    mimeTypes: ['text/markdown', 'text/plain'],
    allowInline: true,
    storageExtension: '.md',
  },
  {
    canonicalMimeType: 'application/json',
    extensions: ['json'],
    mimeTypes: ['application/json', 'text/json', 'text/plain'],
    allowInline: true,
    storageExtension: '.json',
  },
  {
    canonicalMimeType: 'text/csv',
    extensions: ['csv'],
    mimeTypes: ['text/csv', 'application/csv', 'text/plain'],
    allowInline: true,
    storageExtension: '.csv',
  },
  {
    canonicalMimeType: 'application/zip',
    extensions: ['zip'],
    mimeTypes: ['application/zip', 'application/x-zip-compressed'],
    allowInline: false,
    storageExtension: '.zip',
  },
  {
    canonicalMimeType: 'application/vnd.rar',
    extensions: ['rar'],
    mimeTypes: ['application/vnd.rar'],
    allowInline: false,
    storageExtension: '.rar',
  },
  {
    canonicalMimeType: 'application/x-7z-compressed',
    extensions: ['7z'],
    mimeTypes: ['application/x-7z-compressed'],
    allowInline: false,
    storageExtension: '.7z',
  },
  {
    canonicalMimeType: 'application/gzip',
    extensions: ['gz', 'tgz'],
    mimeTypes: ['application/gzip', 'application/x-gzip'],
    allowInline: false,
    storageExtension: '.gz',
  },
];

const INLINE_UPLOAD_EXTENSIONS = new Set<string>(
  UPLOAD_POLICIES.filter((policy: UploadPolicy) => policy.allowInline).map((policy: UploadPolicy) => policy.storageExtension),
);

export const ACCEPTED_UPLOAD_FILE_TYPES = UPLOAD_POLICIES.flatMap((policy: UploadPolicy) =>
  policy.extensions.map((extension: string) => `.${extension}`),
).join(',');

export const resolveUploadPolicy = (file: UploadedFile): ResolvedUploadPolicy => {
  const fileName = decodeUploadFileName(file.originalname).trim();
  if (!fileName) {
    throw new BadRequestException('文件名不能为空');
  }

  const normalizedMimeType = file.mimetype.toLowerCase();
  const extension = path.extname(fileName).slice(1).toLowerCase();
  if (!extension) {
    throw new BadRequestException('不支持无扩展名文件');
  }

  const matchedPolicy = UPLOAD_POLICIES.find((policy: UploadPolicy) => {
    const matchesExtension = policy.extensions.includes(extension);
    const matchesMimeType = policy.mimeTypes.includes(normalizedMimeType) || GENERIC_BINARY_MIME_TYPES.has(normalizedMimeType);
    return matchesExtension && matchesMimeType;
  });

  if (!matchedPolicy) {
    throw new BadRequestException('文件类型不支持');
  }

  return {
    fileName,
    mimeType: matchedPolicy.canonicalMimeType,
    storageExtension: matchedPolicy.storageExtension,
  };
};

export const getStaticUploadHeaders = (absoluteFilePath: string): Record<string, string> => {
  const extension = path.extname(absoluteFilePath).toLowerCase();
  return {
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': INLINE_UPLOAD_EXTENSIONS.has(extension) ? 'inline' : 'attachment',
  };
};
