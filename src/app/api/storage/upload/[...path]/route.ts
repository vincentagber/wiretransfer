import { NextRequest, NextResponse } from 'next/server';
import { uploadFile, readFile, removeObject, getStoragePath } from '@/lib/storage';

interface RouteContext {
  params: { path: string[] };
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const objectKey = params.path.join('/');
    const buffer = Buffer.from(await request.arrayBuffer());
    const contentType = request.headers.get('content-type') || 'application/octet-stream';

    await uploadFile(objectKey, buffer as unknown as Uint8Array, contentType);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Storage upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Upload failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    const objectKey = params.path.join('/');
    await removeObject(objectKey);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Storage delete error:', error);
    return NextResponse.json(
      { error: error.message || 'Delete failed' },
      { status: 500 }
    );
  }
}
