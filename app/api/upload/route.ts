import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import {
  AADHAAR_MAX_SIZE_BYTES,
  AADHAAR_MAX_SIZE_LABEL,
  validateAadhaarFile,
} from '@/lib/aadhaar-upload';

// Configure Cloudinary explicitly
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dtsnvrypk',
  api_key: '417265431864224',
  api_secret: 'j6aoD3rSLo7cHhTsC1svxx1dKEA',
  secure: true,
});

function sanitizeBaseName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, '');
  return withoutExt.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'document';
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const purpose = String(formData.get('purpose') || '');

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    let resolvedMime = file.type || 'image/jpeg';
    if (purpose === 'aadhaar') {
      const check = validateAadhaarFile({
        name: file.name || 'aadhaar',
        type: file.type,
        size: file.size,
      });
      if (!check.valid || !check.mimeType) {
        const status = file.size > AADHAAR_MAX_SIZE_BYTES ? 413 : 400;
        return NextResponse.json(
          { error: check.error || `File must be a PDF or image up to ${AADHAAR_MAX_SIZE_LABEL}.` },
          { status }
        );
      }
      resolvedMime = check.mimeType;
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const b64 = buffer.toString('base64');
    const dataURI = `data:${resolvedMime};base64,${b64}`;

    const baseFolder = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_FOLDER || 'atlas-trails';
    const folder = purpose === 'aadhaar' ? `${baseFolder}/aadhaar` : baseFolder;
    const isPdf = resolvedMime === 'application/pdf';

    const uploadOptions: Record<string, any> = {
      folder,
      resource_type: isPdf ? 'raw' : 'image',
    };

    if (isPdf) {
      uploadOptions.public_id = `${sanitizeBaseName(file.name || 'aadhaar')}-${Date.now()}.pdf`;
    }

    const result = await cloudinary.uploader.upload(dataURI, uploadOptions);

    return NextResponse.json({
      secure_url: result.secure_url,
      fileName: file.name,
      mimeType: resolvedMime,
      bytes: file.size,
    });
  } catch (error: any) {
    console.error('API Upload error:', error);
    return NextResponse.json({ error: error.message || 'Error uploading file' }, { status: 500 });
  }
}
