'use client';

import { useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AADHAAR_ACCEPT_ATTR,
  AADHAAR_MAX_SIZE_LABEL,
  type AadhaarCardAttachment,
  formatFileSize,
  uploadAadhaarFile,
  validateAadhaarFile,
} from '@/lib/aadhaar-upload';

interface AadhaarUploadFieldProps {
  value: AadhaarCardAttachment | null;
  onChange: (value: AadhaarCardAttachment | null) => void;
  accentColor?: string;
  compact?: boolean;
  label?: string;
}

export function AadhaarUploadField({
  value,
  onChange,
  accentColor = '#4f46e5',
  compact = false,
  label = 'Aadhaar Card (Optional)',
}: AadhaarUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateAadhaarFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid file.');
      return;
    }

    setError('');
    setUploading(true);
    try {
      const uploaded = await uploadAadhaarFile(file);
      onChange(uploaded);
    } catch (err: any) {
      setError(err?.message || 'Failed to upload Aadhaar card. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const isPdf = value?.mimeType === 'application/pdf' || value?.url?.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
          {label}
        </label>
        <span className="text-[11px] text-gray-400">
          PDF or Image · Max {AADHAAR_MAX_SIZE_LABEL}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={AADHAAR_ACCEPT_ATTR}
        onChange={handleFileSelect}
        className="hidden"
      />

      {value?.url ? (
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
          {isPdf ? (
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-100">
              <FileText className="h-5 w-5" />
            </div>
          ) : (
            <img
              src={value.url}
              alt={value.fileName || 'Aadhaar card'}
              className="h-11 w-11 flex-shrink-0 rounded-lg object-cover border border-gray-200 bg-white"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-800">
              {value.fileName || 'Aadhaar Document'}
            </p>
            <p className="text-xs text-gray-500">
              {isPdf ? 'PDF Document' : 'Image'}
              {value.size ? ` · ${formatFileSize(value.size)}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <a
              href={value.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-white transition-colors"
              title="View Aadhaar Card"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 bg-white border border-gray-200 hover:bg-indigo-50 transition-colors disabled:opacity-50"
            >
              {uploading ? 'Uploading...' : 'Replace'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                onChange(null);
              }}
              disabled={uploading}
              className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
              title="Remove Aadhaar Card"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={`w-full rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/70 hover:bg-gray-50 hover:border-gray-300 transition-colors text-left flex items-center gap-3 disabled:opacity-60 ${
            compact ? 'px-3.5 py-3' : 'px-4 py-3.5'
          }`}
        >
          <div
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: accentColor }}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-800">
              {uploading ? 'Uploading Aadhaar card...' : 'Upload Aadhaar Card'}
            </p>
            <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
              <ImageIcon className="h-3 w-3" /> JPG, PNG, WebP or PDF (max {AADHAAR_MAX_SIZE_LABEL})
            </p>
          </div>
        </button>
      )}

      {error && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
