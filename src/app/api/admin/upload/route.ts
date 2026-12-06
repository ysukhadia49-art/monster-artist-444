import { NextResponse } from 'next/server';
import { getAdminDb, requireAdmin } from '@/lib/auth/require-admin';

const ALLOWED_MEDIA = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
];
const MAX_SIZE = 25 * 1024 * 1024; // 25MB for product video/images

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string) || 'product-media';

    if (!file) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }
    if (!['product-media', 'brand-assets'].includes(bucket)) {
      return NextResponse.json({ error: 'Invalid bucket.' }, { status: 400 });
    }
    if (!ALLOWED_MEDIA.includes(file.type)) {
      return NextResponse.json({ error: 'Unsupported media type.' }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File exceeds 25MB limit.' }, { status: 400 });
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const adminDb = await getAdminDb();
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error } = await adminDb.storage
      .from(bucket)
      .upload(fileName, buffer, { contentType: file.type, upsert: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: pub } = adminDb.storage.from(bucket).getPublicUrl(fileName);
    return NextResponse.json({ url: pub.publicUrl });
  } catch {
    return NextResponse.json({ error: 'Upload failed.' }, { status: 500 });
  }
}
