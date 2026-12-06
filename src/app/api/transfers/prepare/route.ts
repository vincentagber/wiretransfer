import { NextResponse } from 'next/server';
import { calculateExpiryDate } from '@/lib/formatters';
import { validateTransferFiles } from '@/lib/file-utils';
import { getPlanForUser } from '@/lib/billing';
import { createUploadToken, createTransferFileId, createTransferId, hashUploadToken } from '@/lib/r2';
import { createSignedUploadUrl } from '@/lib/storage';
import { insertTransfer, insertTransferFile, isPersistentTransferStorageConfigured } from '@/lib/r2-transfer-store';
import { getAuthenticatedUser } from '@/lib/auth';
import { hashPassword } from '@/lib/crypto';
import type { ExpiryOption } from '@/lib/types';

export const runtime = 'nodejs';

const EXPIRY_OPTIONS: ExpiryOption[] = ['1-day', '3-days', '1-week', '2-weeks', '1-month'];

interface UploadFileInput {
  name: string;
  size: number;
  type: string;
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
      (typeof entry.type !== 'string' && entry.type !== undefined)
    ) {
      return null;
    }

    const type =
      typeof entry.type === 'string' ? entry.type.slice(0, 255) : 'application/octet-stream';
    files.push({
      name: entry.name,
      size: entry.size,
      type: /[\u0000-\u001F\u007F]/.test(type) ? 'application/octet-stream' : type,
    });
  }

  return files;
}

export async function POST(request: Request) {
  try {
    if (!isPersistentTransferStorageConfigured()) {
      return NextResponse.json({ error: 'Storage is not configured.' }, { status: 503 });
    }

    const body: unknown = await request.json();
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
    const expiresAt = calculateExpiryDate(expiryOption).toISOString();
    const uploadToken = createUploadToken();
    const uploadTokenHash = hashUploadToken(uploadToken);
    const passwordHash = password ? await hashPassword(password) : null;
    const totalSize = files.reduce((total, file) => total + file.size, 0);

    await insertTransfer({
      id,
      owner_id: user?.id ?? null,
      upload_token_hash: uploadTokenHash,
      status: 'uploading',
      expires_in: expiryOption,
      expires_at: expiresAt,
      total_size: totalSize,
      file_count: files.length,
      password_hash: passwordHash,
    });

    const uploadFiles = [];
    for (const file of files) {
      const fileId = createTransferFileId();
      const objectKey = `${id}/${fileId}`;

      const { url: uploadUrl } = await createSignedUploadUrl(objectKey);

      const status = file.size === 0 ? 'complete' : 'uploading';
      await insertTransferFile({
        id: fileId,
        transfer_id: id,
        object_key: objectKey,
        multipart_upload_id: null,
        name: file.name,
        size: file.size,
        content_type: file.type,
        status,
      });

      if (file.size === 0) {
        await fetch(uploadUrl, {
          method: 'PUT',
          body: new Uint8Array(),
          headers: { 'Content-Type': file.type },
        });
      }

      uploadFiles.push({
        id: fileId,
        name: file.name,
        size: file.size,
        type: file.type,
        uploadUrl,
      });
    }

    return NextResponse.json({
      id,
      files: uploadFiles,
      uploadToken,
    });
  } catch (error) {
    console.error('Unable to prepare transfer upload:', error);
    return NextResponse.json(
      { error: 'Could not prepare this transfer. Please try again.' },
      { status: 500 }
    );
  }
}
