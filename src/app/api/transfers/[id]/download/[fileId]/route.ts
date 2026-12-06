import { NextRequest, NextResponse } from 'next/server';
import { createSignedDownloadUrl } from '@/lib/storage';
import { verifyPassword } from '@/lib/crypto';
import { getStoredTransfer, isPersistentTransferStorageConfigured, recordTransferDownload } from '@/lib/r2-transfer-store';

interface Params {
  params: {
    id: string;
    fileId: string;
  };
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id, fileId } = params;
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
      return NextResponse.json({ error: 'Transfer not found.' }, { status: 404 });
    }

    if (stored.transfer.status !== 'complete') {
      return NextResponse.json({ error: 'Transfer is not ready yet.' }, { status: 409 });
    }

    if (new Date(stored.transfer.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: 'Transfer has expired.' }, { status: 410 });
    }

    if (
      stored.transfer.password_hash &&
      (!password || !(await verifyPassword(password, stored.transfer.password_hash)))
    ) {
      return NextResponse.json({ error: 'Password required or incorrect.' }, { status: 401 });
    }

    const file = stored.files.find((candidate) => candidate.id === fileId);
    if (!file || file.status !== 'complete') {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }

    const counted = await recordTransferDownload(id);
    if (!counted) {
      return NextResponse.json({ error: 'Transfer has expired.' }, { status: 410 });
    }

    const safeAsciiName = file.name.replace(/[^\x20-\x7E]|["\\\r\n]/g, '_');
    const encodedName = encodeURIComponent(file.name).replace(/['()*]/g, (character) =>
      `%${character.charCodeAt(0).toString(16).toUpperCase()}`
    );
    const downloadUrl = await createSignedDownloadUrl(file.object_key, 15 * 60);
    return NextResponse.redirect(downloadUrl);
  } catch (error: any) {
    console.error('Error downloading file:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
