export interface PreviewableFile {
  name: string;
  url: string;
  mimeType: string;
  size: number;
}

export const ACCEPTED_ATTACHMENT_FILE_TYPES = [
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
  '.mp4',
  '.webm',
  '.pdf',
  '.docx',
  '.xlsx',
  '.txt',
  '.md',
  '.markdown',
  '.json',
  '.csv',
  '.log',
  '.zip',
  '.rar',
  '.7z',
  '.gz',
  '.tgz',
].join(',');

type AttachmentKind = 'image' | 'audio' | 'video' | 'pdf' | 'text' | 'docx' | 'excel' | 'archive' | 'document' | 'file';

const textExtensions = new Set([
  'txt',
  'md',
  'markdown',
  'json',
  'csv',
  'log',
]);

const archiveExtensions = new Set(['zip', 'rar', '7z', 'tar', 'gz', 'tgz']);
const docxExtensions = new Set(['docx']);
const excelExtensions = new Set(['xls', 'xlsx']);
const documentExtensions = new Set(['doc', 'ppt', 'pptx']);
const unsafeMimeTypes = new Set(['text/html', 'image/svg+xml']);
const unsafeExtensions = new Set(['html', 'htm', 'svg']);

export const formatFileSize = (size: number): string => {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

export const getFileExtension = (fileName: string): string => {
  const segments = fileName.split('.');
  if (segments.length < 2) {
    return '';
  }

  return segments.at(-1)?.toLowerCase() ?? '';
};

export const getAttachmentKind = (mimeType: string, fileName: string): AttachmentKind => {
  const extension = getFileExtension(fileName);
  const normalizedMimeType = mimeType.toLowerCase();

  if (unsafeMimeTypes.has(normalizedMimeType) || unsafeExtensions.has(extension)) {
    return 'file';
  }

  if (normalizedMimeType.startsWith('image/')) {
    return 'image';
  }

  if (normalizedMimeType.startsWith('audio/')) {
    return 'audio';
  }

  if (normalizedMimeType.startsWith('video/')) {
    return 'video';
  }

  if (normalizedMimeType === 'application/pdf' || extension === 'pdf') {
    return 'pdf';
  }

  if (normalizedMimeType.startsWith('text/') || normalizedMimeType.includes('json') || textExtensions.has(extension)) {
    return 'text';
  }

  if (
    normalizedMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    docxExtensions.has(extension)
  ) {
    return 'docx';
  }

  if (
    normalizedMimeType === 'application/vnd.ms-excel' ||
    normalizedMimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    excelExtensions.has(extension)
  ) {
    return 'excel';
  }

  if (archiveExtensions.has(extension)) {
    return 'archive';
  }

  if (documentExtensions.has(extension)) {
    return 'document';
  }

  return 'file';
};

export const canPreviewAttachment = (mimeType: string, fileName: string): boolean => {
  const kind = getAttachmentKind(mimeType, fileName);
  return ['image', 'audio', 'video', 'pdf', 'text', 'docx', 'excel'].includes(kind);
};

export const isTextPreviewableAttachment = (mimeType: string, fileName: string): boolean =>
  getAttachmentKind(mimeType, fileName) === 'text';

export const getAttachmentTypeLabel = (mimeType: string, fileName: string): string => {
  const kind = getAttachmentKind(mimeType, fileName);
  const extension = getFileExtension(fileName);

  switch (kind) {
    case 'image':
      return '图片';
    case 'audio':
      return '音频';
    case 'video':
      return '视频';
    case 'pdf':
      return 'PDF';
    case 'text':
      if (extension === 'md' || extension === 'markdown') {
        return 'Markdown';
      }
      if (extension === 'json') {
        return 'JSON';
      }
      return extension ? extension.toUpperCase() : '文本';
    case 'docx':
      return 'Word';
    case 'excel':
      return 'Excel';
    case 'archive':
      return '压缩包';
    case 'document':
      return extension ? extension.toUpperCase() : '文档';
    default:
      return extension ? extension.toUpperCase() : '文件';
  }
};

export const getAttachmentIconLabel = (mimeType: string, fileName: string): string => {
  const kind = getAttachmentKind(mimeType, fileName);
  const extension = getFileExtension(fileName);

  switch (kind) {
    case 'image':
      return 'IMG';
    case 'audio':
      return 'SND';
    case 'video':
      return 'VID';
    case 'pdf':
      return 'PDF';
    case 'archive':
      return 'ZIP';
    case 'docx':
      return 'DOC';
    case 'excel':
      return 'XLS';
    case 'document':
      return extension ? extension.slice(0, 3).toUpperCase() : 'DOC';
    case 'text':
      return extension ? extension.slice(0, 3).toUpperCase() : 'TXT';
    default:
      return extension ? extension.slice(0, 3).toUpperCase() : 'FILE';
  }
};

export const getAttachmentIconClass = (mimeType: string, fileName: string): string => {
  const kind = getAttachmentKind(mimeType, fileName);
  const extension = getFileExtension(fileName);

  switch (extension) {
    case 'png':
      return 'icon-image-PNG';
    case 'jpg':
    case 'jpeg':
      return 'icon-image-jpeg';
    case 'gif':
      return 'icon-image-gif';
    case 'pic':
      return 'icon-image-pic';
    case 'mp3':
      return 'icon-mp3';
    case 'mp4':
      return 'icon-mp4';
    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
      return 'icon-js';
    case 'css':
    case 'scss':
    case 'sass':
    case 'less':
      return 'icon-css';
    case 'txt':
    case 'md':
    case 'markdown':
    case 'log':
      return 'icon-txt';
    case 'doc':
    case 'docx':
      return 'icon-office-doc';
    case 'ppt':
    case 'pptx':
      return 'icon-office-ppt';
    case 'xls':
    case 'xlsx':
      return 'icon-office-els';
    case 'pdf':
      return 'icon-office-pdf';
    case 'zip':
      return 'icon-zip';
    case 'rar':
    case '7z':
    case 'tar':
    case 'gz':
    case 'tgz':
      return 'icon-rar1';
    case 'apk':
      return 'icon-apk1';
    case 'ipa':
      return 'icon-ipa1';
    case 'exe':
      return 'icon-exe';
  }

  switch (kind) {
    case 'image':
      return 'icon-image';
    case 'audio':
      return 'icon-music';
    case 'video':
      return 'icon-video';
    case 'pdf':
      return 'icon-pdf';
    case 'text':
      return 'icon-txt';
    case 'docx':
      return 'icon-office-doc';
    case 'excel':
      return 'icon-office-els';
    case 'archive':
      return 'icon-zip';
    case 'document':
      return 'icon-file';
    default:
      return 'icon-file';
  }
};

export const getAttachmentPrimaryAction = (mimeType: string, fileName: string): string => {
  const kind = getAttachmentKind(mimeType, fileName);

  if (kind === 'audio') {
    return '播放';
  }

  if (canPreviewAttachment(mimeType, fileName)) {
    return '预览';
  }

  return '下载';
};
