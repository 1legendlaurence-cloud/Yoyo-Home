export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const TARGET_IMAGE_WIDTH = 800;
export const TARGET_IMAGE_BYTES = 100 * 1024; // 100 KB

export interface ResizedDishImage {
  blob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
}

export class ImageResizeError extends Error {
  code: 'too_large' | 'invalid_type' | 'decode_failed';
  constructor(code: 'too_large' | 'invalid_type' | 'decode_failed') {
    super(code);
    this.name = 'ImageResizeError';
    this.code = code;
  }
}

function loadBitmap(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new ImageResizeError('decode_failed'));
    };
    img.src = objectUrl;
  });
}

function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new ImageResizeError('decode_failed'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

/**
 * Resizes a dish image in the browser to max 800px wide, converts it to WebP,
 * aims for under 100 KB, and rejects files over 5 MB before resizing.
 */
export async function resizeDishImageToWebp(file: File): Promise<ResizedDishImage> {
  if (!file.type.startsWith('image/')) {
    throw new ImageResizeError('invalid_type');
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new ImageResizeError('too_large');
  }

  const img = await loadBitmap(file);
  const scale = img.naturalWidth > TARGET_IMAGE_WIDTH ? TARGET_IMAGE_WIDTH / img.naturalWidth : 1;
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new ImageResizeError('decode_failed');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const qualities = [0.82, 0.72, 0.62, 0.52, 0.42];
  let bestBlob = await canvasToWebp(canvas, qualities[0]);

  for (let i = 1; i < qualities.length && bestBlob.size > TARGET_IMAGE_BYTES; i += 1) {
    bestBlob = await canvasToWebp(canvas, qualities[i]);
  }

  return {
    blob: bestBlob,
    width,
    height,
    sizeBytes: bestBlob.size,
  };
}
