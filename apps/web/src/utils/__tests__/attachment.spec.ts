import { describe, expect, it } from 'vitest';
import { canPreviewAttachment, getAttachmentIconClass, getAttachmentKind, getAttachmentTypeLabel } from '../attachment';

describe('attachment utils', () => {
  it('marks docx and excel as previewable office files', () => {
    expect(getAttachmentKind('application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'a.docx')).toBe('docx');
    expect(getAttachmentKind('application/vnd.ms-excel', 'a.xls')).toBe('excel');
    expect(canPreviewAttachment('application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'a.docx')).toBe(true);
    expect(canPreviewAttachment('application/vnd.ms-excel', 'a.xls')).toBe(true);
  });

  it('keeps unsupported legacy office files non-previewable', () => {
    expect(getAttachmentKind('application/msword', 'a.doc')).toBe('document');
    expect(canPreviewAttachment('application/msword', 'a.doc')).toBe(false);
    expect(getAttachmentTypeLabel('application/msword', 'a.doc')).toBe('DOC');
  });

  it('maps common file extensions to iconfont classes', () => {
    expect(getAttachmentIconClass('image/png', 'cover.png')).toBe('icon-image-PNG');
    expect(getAttachmentIconClass('audio/mpeg', 'demo.mp3')).toBe('icon-mp3');
    expect(getAttachmentIconClass('application/pdf', 'spec.pdf')).toBe('icon-office-pdf');
    expect(getAttachmentIconClass('application/zip', 'archive.zip')).toBe('icon-zip');
    expect(getAttachmentIconClass('application/octet-stream', 'script.js')).toBe('icon-js');
  });

  it('does not treat html and svg as previewable text or images', () => {
    expect(canPreviewAttachment('text/html', 'payload.html')).toBe(false);
    expect(canPreviewAttachment('image/svg+xml', 'payload.svg')).toBe(false);
    expect(getAttachmentKind('text/html', 'payload.html')).toBe('file');
  });
});
