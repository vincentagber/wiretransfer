import { NextRequest, NextResponse } from 'next/server';
import { validateTransferFiles } from '@/lib/file-utils';
import { getPlanForUser } from '@/lib/billing';
import { createTransferFileId, createTransferId, hashUploadToken } from '@/lib/r2';
import { uploadFile } from '@/lib/storage';
import { insertTransfer, insertTransferFile } from '@/lib/r2-transfer-store';
import { getAuthenticatedUser } from '@/lib/auth';
import { hashPassword } from '@/lib/crypto';
import type { ExpiryOption } from '@/lib/types';
import type { CreateTransferPayload } from '@/lib/types';

export const runtime = 'nodejs';

const EXPIRY_OPTIONS: ExpiryOption[] = ['1-day', '3-days', '1-week', '2-weeks', '1-month'];

interface UploadFileInput {
  name: string;
  size: number;
  type: string;
  contentBase64: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseUploadFiles(value: unknown): UploadFileInput[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const files: UploadFileInput[] = [];

  for (const entry of value) {
    if (
      !isRecord(entry) ||
      typeof entry.name !== 'string' ||
      entry.name.trim().length === 0 ||
      entry.name.length > 255 ||
      typeof entry.size !== 'number' ||
      !Number.isSafeInteger(entry.size) ||
      entry.size < 0 ||
      typeof entry.type !== 'string' ||
      typeof entry.contentBase64 !== 'string'
    ) {
      return null;
    }

    files.push({
      name: entry.name,
      size: entry.size,
      type: /[\u0000-\u001F\u007F]/.test(entry.type) ? 'application/octet-stream' : entry.type,
      contentBase64: entry.contentBase64,
    });
  }

  return files;
}

export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json();
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Invalid upload request.' }, { status: 400 });
    }

    const files = parseUploadFiles(body.files);
    if (!files) {
      return NextResponse.json({ error: 'Please provide valid file details.' }, { status: 400 });
    }

    const expiresIn = body.expiresIn;
    if (typeof expiresIn !== 'string' || !EXPIRY_OPTIONS.includes(expiresIn as ExpiryOption)) {
      return NextResponse.json({ error: 'Choose a valid transfer expiration.' }, { status: 400 });
    }
    const expiryOption = expiresIn as ExpiryOption;

    const password =
      typeof body.password === 'string' && body.password.trim().length > 0
        ? body.password.trim()
        : null;
    if (password && password.length > 128) {
      return NextResponse.json({ error: 'Transfer passwords must be 128 characters or fewer.' }, { status: 400 });
    }

    const user = await getAuthenticatedUser();
    const plan = await getPlanForUser(user?.id ?? null);
    const validation = validateTransferFiles(files, plan);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    if (
      plan === 'free' &&
      (expiryOption === '2-weeks' || expiryOption === '1-month')
    ) {
      return NextResponse.json({ error: 'Longer transfer expiration requires Pro.' }, { status: 403 });
    }

    const id = createTransferId();
    const { calculateExpiryDate } = await import('@/lib/formatters');
    const expiresAt = calculateExpiryDate(expiryOption).toISOString();
    const uploadTokenHash = hashUploadToken(createTransferId());
    const passwordHash = password ? await hashPassword(password) : null;
    const totalSize = files.reduce((total, file) => total + file.size, 0);

    await insertTransfer({
      id,
      owner_id: user?.id ?? null,
      upload_token_hash: uploadTokenHash,
      status: 'complete',
      expires_in: expiryOption,
      expires_at: expiresAt,
      total_size: totalSize,
      file_count: files.length,
      password_hash: passwordHash,
    });

    for (const file of files) {
      const fileId = createTransferFileId();
      const objectKey = `${id}/${fileId}`;
      const buffer = Buffer.from(file.contentBase64, 'base64');

      await uploadFile(objectKey, buffer as unknown as Uint8Array, file.type);

      await insertTransferFile({
        id: fileId,
        transfer_id: id,
        object_key: objectKey,
        multipart_upload_id: null,
        name: file.name,
        size: file.size,
        content_type: file.type,
        status: 'complete',
      });
    }

    const { formatExpiryLabel } = await import('@/lib/formatters');
    return NextResponse.json({
      id,
      fileCount: files.length,
      totalSize,
      expiresIn: formatExpiryLabel(expiryOption),
      expiresAt,
      hasPassword: Boolean(passwordHash),
    });
  } catch (error: any) {
    console.error('Error creating transfer:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'WireTransfer API',
  });
}
