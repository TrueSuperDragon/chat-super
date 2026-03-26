export interface CropRect {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

export interface CropImageOptions {
  readonly imageSrc: string;
  readonly fileName: string;
  readonly cropRect: CropRect;
  readonly stageWidth: number;
  readonly stageHeight: number;
  readonly outputSize?: number;
  readonly mimeType?: string;
}

const DEFAULT_OUTPUT_SIZE = 256;
const DEFAULT_MIME_TYPE = 'image/png';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('图片加载失败'));
    image.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('图片裁剪失败'));
        return;
      }
      resolve(blob);
    }, mimeType);
  });
}

export async function cropImageToFile(options: CropImageOptions): Promise<File> {
  const {
    imageSrc,
    fileName,
    cropRect,
    stageWidth,
    stageHeight,
    outputSize = DEFAULT_OUTPUT_SIZE,
    mimeType = DEFAULT_MIME_TYPE,
  } = options;

  const image = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('图片裁剪失败');
  }

  const scale = Math.min(stageWidth / image.naturalWidth, stageHeight / image.naturalHeight);
  const displayedWidth = image.naturalWidth * scale;
  const displayedHeight = image.naturalHeight * scale;
  const imageLeft = (stageWidth - displayedWidth) / 2;
  const imageTop = (stageHeight - displayedHeight) / 2;
  const sourceX = clamp((cropRect.x - imageLeft) / scale, 0, image.naturalWidth);
  const sourceY = clamp((cropRect.y - imageTop) / scale, 0, image.naturalHeight);
  const sourceWidth = clamp(cropRect.size / scale, 1, image.naturalWidth - sourceX);
  const sourceHeight = clamp(cropRect.size / scale, 1, image.naturalHeight - sourceY);

  context.clearRect(0, 0, outputSize, outputSize);
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, outputSize, outputSize);

  const blob = await canvasToBlob(canvas, mimeType);
  const sanitizedFileName = fileName.replace(/\.[^.]+$/, '') || 'image';
  return new File([blob], `cropped-${sanitizedFileName}.png`, { type: mimeType });
}
