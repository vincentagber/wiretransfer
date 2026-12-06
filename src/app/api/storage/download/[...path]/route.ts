import { NextRequest, NextResponse } from 'next/server';
import { readFile } from '@/lib/storage';

interface RouteContext {
  params: { path: string[] };
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const objectKey = params.path.join('/');
    const { buffer, contentType } = await readFile(objectKey);

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error: any) {
    console.error('Storage download error:', error);
    return NextResponse.json(
      { error: error.message || 'File not found' },
      { status: 404 }
    );
  }
}
