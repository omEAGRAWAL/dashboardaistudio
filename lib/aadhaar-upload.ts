export const AADHAAR_MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB (fits safely under Vercel 4.5 MB body limit)
export const AADHAAR_MAX_SIZE_LABEL = '4 MB';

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
      error: 'Only PDF, JPG, PNG, or WebP files are allowed for Aadhaar card upload.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }
  if (file.size > AADHAAR_MAX_SIZE_BYTES) {
    return {
      valid: false,
      error: `File is too large (${formatFileSize(file.size)}). Maximum allowed size is ${AADHAAR_MAX_SIZE_LABEL}.`,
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
    throw new Error(data.error || 'Failed to upload Aadhaar card.');
  }

  return {
    url: data.secure_url,
    fileName: file.name,
    mimeType: validation.mimeType,
    size: file.size,
  };
}
