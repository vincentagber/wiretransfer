import { NextResponse } from 'next/server';
import { canManageUpload } from '@/lib/r2-upload-auth';
import { createSignedUploadUrl } from '@/lib/storage';
import { getStoredTransfer } from '@/lib/r2-transfer-store';

export const runtime = 'nodejs';

interface RouteContext {
  params: { id: string; fileId: string };
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const stored = await getStoredTransfer(params.id);
    if (!stored) {
      return NextResponse.json({ error: 'Transfer not found.' }, { status: 404 });
    }
    if (!(await canManageUpload(stored.transfer, request))) {
      return NextResponse.json({ error: 'You cannot upload to this transfer.' }, { status: 401 });
    }
    if (stored.transfer.status !== 'uploading') {
      return NextResponse.json({ error: 'This transfer is no longer accepting uploads.' }, { status: 409 });
    }
    if (Date.now() > new Date(stored.transfer.expires_at).getTime()) {
      return NextResponse.json({ error: 'This transfer has expired.' }, { status: 410 });
    }

    const file = stored.files.find((candidate) => candidate.id === params.fileId);
    if (!file) {
      return NextResponse.json({ error: 'File upload was not found.' }, { status: 404 });
    }

    const { url } = await createSignedUploadUrl(file.object_key);
    return NextResponse.json({ url });
  } catch (error) {
    console.error('Unable to sign transfer upload:', error);
    return NextResponse.json({ error: 'Could not authorize file upload.' }, { status: 500 });
  }
}
