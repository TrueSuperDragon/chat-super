import { describe, expect, it } from 'vitest';
import { decodeUploadFileName } from '../src/modules/uploads/utils/decode-upload-filename.js';

describe('decodeUploadFileName', () => {
  it('keeps normal ASCII file names unchanged', () => {
    expect(decodeUploadFileName('notes.md')).toBe('notes.md');
  });

  it('repairs UTF-8 Chinese file names interpreted as latin1', () => {
    expect(decodeUploadFileName('thisæµè¯.md')).toBe('this测试.md');
  });

  it('keeps already-correct Chinese file names unchanged', () => {
    expect(decodeUploadFileName('中文简历.pdf')).toBe('中文简历.pdf');
  });
});
