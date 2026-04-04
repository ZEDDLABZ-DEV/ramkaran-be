/** Shared PDF + image rules for vendor/labour document uploads (excludes SVG). */

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/bmp',
  'image/x-ms-bmp',
  'image/tiff',
  'image/x-tiff',
  'image/heic',
  'image/heif',
  'image/avif',
]);

const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.bmp',
  '.tif',
  '.tiff',
  '.heic',
  '.heif',
  '.avif',
] as const;

export function isAllowedDocumentUpload(file: Express.Multer.File): boolean {
  const mime = (file.mimetype || '').toLowerCase();
  if (ALLOWED_MIMES.has(mime)) {
    return true;
  }
  if (
    mime.startsWith('image/') &&
    mime !== 'image/svg+xml' &&
    mime !== 'image/svg+xml-compressed'
  ) {
    return true;
  }
  const name = file.originalname?.toLowerCase() || '';
  return ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));
}

export const DOCUMENT_UPLOAD_TYPE_ERROR =
  'File must be PDF or an image (e.g. JPEG, PNG, GIF, WebP, BMP, TIFF, HEIC, AVIF)';
