'use client';

import { useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AADHAAR_ACCEPT_ATTR,
  AADHAAR_MAX_FILES,
  AADHAAR_MAX_SIZE_LABEL,
  type AadhaarCardAttachment,
  formatFileSize,
  uploadAadhaarFile,
  validateAadhaarFile,
} from '@/lib/aadhaar-upload';

interface AadhaarUploadFieldProps {
  value: AadhaarCardAttachment[];
  onChange: (value: AadhaarCardAttachment[]) => void;
  accentColor?: string;
  compact?: boolean;
  label?: string;
  maxFiles?: number;
}

export function AadhaarUploadField({
  value,
  onChange,
  accentColor = '#4f46e5',
  compact = false,
  label = 'Aadhaar Card (Optional)',
  maxFiles = AADHAAR_MAX_FILES,
}: AadhaarUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [error, setError] = useState('');

  const files = Array.isArray(value) ? value : [];

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    const remainingSlots = Math.max(0, maxFiles - files.length);
    if (remainingSlots === 0) {
      setError(`Maximum ${maxFiles} Aadhaar files can be attached.`);
      return;
    }

    const candidates = selected.slice(0, remainingSlots);
    const errors: string[] = [];
    if (selected.length > remainingSlots) {
      errors.push(`Only ${remainingSlots} more file(s) could be added (max ${maxFiles}).`);
    }

    const validFiles: File[] = [];
    for (const file of candidates) {
      const validation = validateAadhaarFile(file);
      if (!validation.valid) {
        errors.push(validation.error || `${file.name}: Invalid file.`);
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length === 0) {
      setError(errors.join(' '));
      return;
    }

    setError(errors.join(' '));
    setUploadingCount(validFiles.length);

    try {
      const results = await Promise.allSettled(validFiles.map(file => uploadAadhaarFile(file)));
      const uploaded: AadhaarCardAttachment[] = [];
      const uploadErrors: string[] = [...errors];

      for (const res of results) {
        if (res.status === 'fulfilled') {
          uploaded.push(res.value);
        } else {
          uploadErrors.push(res.reason?.message || 'Upload failed.');
        }
      }

      if (uploaded.length > 0) {
        onChange([...files, ...uploaded]);
      }
      if (uploadErrors.length > 0) {
        setError(uploadErrors.join(' '));
      }
    } finally {
      setUploadingCount(0);
    }
  };

  const handleRemove = (index: number) => {
    setError('');
    onChange(files.filter((_, i) => i !== index));
  };

  const isUploading = uploadingCount > 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          {label}
        </label>
        <span className="text-[11px] text-gray-400">
          Images or PDF · Max {AADHAAR_MAX_SIZE_LABEL} each
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={AADHAAR_ACCEPT_ATTR}
        onChange={handleFileSelect}
        className="hidden"
      />

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((item, idx) => {
            const isPdf = item.mimeType === 'application/pdf' || item.url?.toLowerCase().endsWith('.pdf');
            return (
              <div
                key={`${item.url}-${idx}`}
                className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-2.5"
              >
                {isPdf ? (
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-100">
                    <FileText className="h-5 w-5" />
                  </div>
                ) : (
                  <img
                    src={item.url}
                    alt={item.fileName || `Aadhaar ${idx + 1}`}
                    className="h-11 w-11 flex-shrink-0 rounded-lg object-cover border border-gray-200 bg-white"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-800">
                    {item.fileName || `Aadhaar File ${idx + 1}`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {isPdf ? 'PDF Document' : 'Image'}
                    {item.size ? ` · ${formatFileSize(item.size)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-white transition-colors"
                    title="View Aadhaar File"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    disabled={isUploading}
                    className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                    title="Remove Aadhaar File"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {files.length < maxFiles && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          className={`w-full rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/70 hover:bg-gray-50 hover:border-gray-300 transition-colors text-left flex items-center gap-3 disabled:opacity-60 ${
            compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5'
          }`}
        >
          <div
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: accentColor }}
          >
            {isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : files.length > 0 ? (
              <Plus className="h-4 w-4" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-800">
              {isUploading
                ? `Uploading ${uploadingCount} file${uploadingCount > 1 ? 's' : ''}...`
                : files.length > 0
                  ? 'Add more Aadhaar images or PDF'
                  : 'Upload Aadhaar Card (Front / Back)'}
            </p>
            <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
              <ImageIcon className="h-3 w-3" /> Select one or multiple JPG, PNG, WebP, or PDF files (max {AADHAAR_MAX_SIZE_LABEL} each)
            </p>
          </div>
        </button>
      )}

      {error && (
        <p className="flex items-start gap-1.5 text-xs font-medium text-red-600">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
