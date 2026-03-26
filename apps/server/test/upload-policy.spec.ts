import { describe, expect, it } from 'vitest';
import { getStaticUploadHeaders, resolveUploadPolicy } from '../src/modules/uploads/upload-policy.js';

describe('resolveUploadPolicy', () => {
  it('accepts safe image uploads and normalizes the stored extension', () => {
    expect(
      resolveUploadPolicy({
        buffer: Buffer.from('image'),
        mimetype: 'image/png',
        originalname: 'avatar.PNG',
        size: 128,
      }),
    ).toEqual({
      fileName: 'avatar.PNG',
      mimeType: 'image/png',
      storageExtension: '.png',
    });
  });

  it('rejects html uploads even if the payload looks textual', () => {
    expect(() =>
      resolveUploadPolicy({
        buffer: Buffer.from('<html></html>'),
        mimetype: 'text/html',
        originalname: 'payload.html',
        size: 32,
      }),
    ).toThrow('文件类型不支持');
  });

  it('rejects svg uploads to avoid same-origin script execution', () => {
    expect(() =>
      resolveUploadPolicy({
        buffer: Buffer.from('<svg></svg>'),
        mimetype: 'image/svg+xml',
        originalname: 'payload.svg',
        size: 24,
      }),
    ).toThrow('文件类型不支持');
  });
});

describe('getStaticUploadHeaders', () => {
  it('forces downloads for archive files', () => {
    expect(getStaticUploadHeaders('C:/uploads/archive.zip')).toMatchObject({
      'Content-Disposition': 'attachment',
      'X-Content-Type-Options': 'nosniff',
    });
  });
});
