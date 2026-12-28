import { DocumentAttachment } from '../types/monitoring';
import { toISODate } from './compliance';

export const MAX_DOC_BYTES = 2 * 1024 * 1024; // 2 MB limit for browser storage safety
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // Accept up to 5 MB source photo (compressed via canvas)

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function sanitizeSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 48);
}

/**
 * Reads an uploaded image or PDF file into a DocumentAttachment.
 * Compresses large raster images gently so localStorage quota stays healthy.
 */
export async function readFileAsAttachment(file: File): Promise<DocumentAttachment> {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ];
  const isImage = file.type.startsWith('image/');
  if (!allowedTypes.includes(file.type) && !isImage) {
    throw new Error('Format file harus PDF, JPG, PNG, atau WebP.');
  }

  if (!isImage && file.size > MAX_DOC_BYTES) {
    throw new Error('Ukuran file PDF maksimal 2 MB untuk penyimpanan lokal.');
  }

  if (isImage) {
    const compressedUrl = await resizeImageFile(file, 1400, 0.82);
    const approxBytes = Math.round((compressedUrl.length * 3) / 4);
    return {
      fileName: file.name,
      mimeType: 'image/jpeg',
      sizeBytes: approxBytes,
      uploadedAt: toISODate(new Date()),
      dataUrl: compressedUrl,
      isSample: false,
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file lampiran.'));
    reader.readAsDataURL(file);
  });

  return {
    fileName: file.name,
    mimeType: file.type || 'application/pdf',
    sizeBytes: file.size,
    uploadedAt: toISODate(new Date()),
    dataUrl,
    isSample: false,
  };
}

/**
 * Resizes and compresses an employee portrait photo for fast rendering and small storage footprint.
 */
export async function readPhotoAsDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Format foto harus berupa gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error('Ukuran file foto maksimal 5 MB.');
  }
  return resizeImageFile(file, 360, 0.85);
}

function resizeImageFile(
  file: File,
  maxDimension: number,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar tidak valid atau rusak.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function triggerDownloadDataUrl(dataUrl: string, fileName: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
