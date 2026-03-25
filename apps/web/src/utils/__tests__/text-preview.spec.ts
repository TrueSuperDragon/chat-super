import { describe, expect, it } from 'vitest';
import { decodePreviewText, isMarkdownFileName, parseCharsetFromContentType } from '../text-preview';

describe('text preview utils', () => {
  it('parses charset from content-type', () => {
    expect(parseCharsetFromContentType('text/plain; charset=utf-8')).toBe('utf-8');
    expect(parseCharsetFromContentType('text/plain; charset=gb2312')).toBe('gb18030');
  });

  it('decodes utf-8 chinese content', () => {
    const utf8Buffer = new TextEncoder().encode('中文内容').buffer;
    expect(decodePreviewText(utf8Buffer, 'utf-8')).toBe('中文内容');
  });

  it('prefers valid utf-8 markdown chinese text without charset hint', () => {
    const markdownBuffer = new TextEncoder().encode('# 使用指南\n\n这是一个 Markdown 文档。\n').buffer;
    expect(decodePreviewText(markdownBuffer, null)).toContain('这是一个 Markdown 文档');
  });

  it('falls back to gb18030 for chinese legacy encodings', () => {
    const gbkBytes = Uint8Array.from([0xd6, 0xd0, 0xce, 0xc4]).buffer;
    expect(decodePreviewText(gbkBytes, null)).toBe('中文');
  });

  it('respects utf-8 bom', () => {
    const bomUtf8Bytes = Uint8Array.from([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('带BOM的内容')]).buffer;
    expect(decodePreviewText(bomUtf8Bytes, null)).toContain('带BOM的内容');
  });

  it('detects markdown file names', () => {
    expect(isMarkdownFileName('README.md')).toBe(true);
    expect(isMarkdownFileName('notes.markdown')).toBe(true);
    expect(isMarkdownFileName('notes.txt')).toBe(false);
  });
});
