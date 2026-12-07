export const AADHAAR_MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB per file (fits safely under Vercel 4.5 MB body limit)
export const AADHAAR_MAX_SIZE_LABEL = '4 MB';
export const AADHAAR_MAX_FILES = 10;

export const AADHAAR_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const AADHAAR_ACCEPT_ATTR = '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp';

export interface AadhaarCardAttachment {
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
}

const EXTENSION_TO_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export function resolveAadhaarMimeType(fileName: string, mimeType?: string): string {
  const normalizedMime = (mimeType || '').toLowerCase().trim();
  if (normalizedMime === 'image/jpg') return 'image/jpeg';
  if ((AADHAAR_ALLOWED_MIME_TYPES as readonly string[]).includes(normalizedMime)) {
    return normalizedMime;
  }
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_TO_MIME[ext] || '';
}

export function validateAadhaarFile(file: { name: string; type?: string; size: number }): {
  valid: boolean;
  mimeType?: string;
  error?: string;
} {
  const resolvedMime = resolveAadhaarMimeType(file.name, file.type);
  if (!resolvedMime) {
    return {
      valid: false,
      error: `${file.name}: Only PDF, JPG, PNG, or WebP files are allowed.`,
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: `${file.name}: Selected file is empty.` };
  }
  if (file.size > AADHAAR_MAX_SIZE_BYTES) {
    return {
      valid: false,
      error: `${file.name}: File is too large (${formatFileSize(file.size)}). Max allowed size is ${AADHAAR_MAX_SIZE_LABEL} per file.`,
    };
  }
  return { valid: true, mimeType: resolvedMime };
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeAadhaarList(booking: any): AadhaarCardAttachment[] {
  if (Array.isArray(booking?.aadhaarCards) && booking.aadhaarCards.length > 0) {
    return booking.aadhaarCards
      .filter((item: any) => item && typeof item.url === 'string' && item.url.trim())
      .map((item: any) => ({
        url: item.url,
        fileName: item.fileName || 'Aadhaar Card',
        mimeType: item.mimeType || (item.url.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
        size: Number(item.size) || 0,
      }));
  }
  if (booking?.aadhaarCard?.url) {
    return [
      {
        url: booking.aadhaarCard.url,
        fileName: booking.aadhaarCard.fileName || 'Aadhaar Card',
        mimeType: booking.aadhaarCard.mimeType || 'image/jpeg',
        size: Number(booking.aadhaarCard.size) || 0,
      },
    ];
  }
  if (booking?.aadhaarCardUrl) {
    return [
      {
        url: booking.aadhaarCardUrl,
        fileName: 'Aadhaar Card',
        mimeType: booking.aadhaarCardUrl.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
        size: 0,
      },
    ];
  }
  return [];
}

export async function uploadAadhaarFile(file: File): Promise<AadhaarCardAttachment> {
  const validation = validateAadhaarFile(file);
  if (!validation.valid || !validation.mimeType) {
    throw new Error(validation.error || 'Invalid Aadhaar file.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('purpose', 'aadhaar');

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error || `Failed to upload ${file.name}.`);
  }

  return {
    url: data.secure_url,
    fileName: file.name,
    mimeType: validation.mimeType,
    size: file.size,
  };
}
