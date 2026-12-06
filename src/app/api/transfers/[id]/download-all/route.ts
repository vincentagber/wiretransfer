import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { getStoredTransfer, isPersistentTransferStorageConfigured, recordTransferDownload } from '@/lib/r2-transfer-store';
import { createSignedDownloadUrl } from '@/lib/storage';
import { verifyPassword } from '@/lib/crypto';

interface Params {
  params: {
    id: string;
  };
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id } = params;
    const searchParams = req.nextUrl.searchParams;
    const password = searchParams.get('pwd') || undefined;

    if (!isPersistentTransferStorageConfigured()) {
      return NextResponse.json(
        { error: 'Storage is not configured.' },
        { status: 503 }
      );
    }

    const stored = await getStoredTransfer(id);
    if (!stored) {
      return NextResponse.json(
        { error: 'Transfer not found.' },
        { status: 404 }
      );
    }

    if (stored.transfer.status !== 'complete') {
      return NextResponse.json(
        { error: 'Transfer is not ready yet.' },
        { status: 409 }
      );
    }

    if (new Date(stored.transfer.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: 'Transfer has expired.' },
        { status: 410 }
      );
    }

    if (
      stored.transfer.password_hash &&
      (!password || !(await verifyPassword(password, stored.transfer.password_hash)))
    ) {
      return NextResponse.json(
        { error: 'Password required or incorrect.' },
        { status: 401 }
      );
    }

    const completeFiles = stored.files.filter((file) => file.status === 'complete');
    if (completeFiles.length === 0) {
      return NextResponse.json(
        { error: 'No files available for download.' },
        { status: 404 }
      );
    }

    const counted = await recordTransferDownload(id);
    if (!counted) {
      return NextResponse.json({ error: 'Transfer has expired.' }, { status: 410 });
    }

    const zip = new JSZip();

    for (const file of completeFiles) {
      const downloadUrl = await createSignedDownloadUrl(file.object_key, 15 * 60);
      const fileResponse = await fetch(downloadUrl);
      if (!fileResponse.ok) {
        console.error(`Failed to fetch ${file.name}: HTTP ${fileResponse.status}`);
        continue;
      }
      const fileBuffer = await fileResponse.arrayBuffer();
      zip.file(file.name, fileBuffer);
    }

    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    const zipBytes = new Uint8Array(zipBuffer);

    return new NextResponse(zipBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="WireTransfer_${id}.zip"`,
        'Content-Length': zipBytes.length.toString(),
      },
    });
  } catch (error: any) {
    console.error('Error generating transfer ZIP:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error while generating archive' },
      { status: 500 }
    );
  }
}
