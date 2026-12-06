import { formatExpiryLabel } from './formatters';
import { query, queryOne, execute } from './db';
import type { TransferMetadataResponse } from './types';

export interface StoredTransfer {
  id: string;
  owner_id: string | null;
  upload_token_hash: string | null;
  status: 'uploading' | 'complete' | 'expired';
  expires_in: '1-day' | '3-days' | '1-week' | '2-weeks' | '1-month';
  expires_at: string;
  total_size: number;
  file_count: number;
  password_hash: string | null;
  download_count: number;
  created_at: string;
}

export interface StoredTransferFile {
  id: string;
  transfer_id: string;
  object_key: string;
  multipart_upload_id: string | null;
  name: string;
  size: number;
  content_type: string;
  status: 'uploading' | 'complete';
  created_at: string;
}

export interface StoredTransferWithFiles {
  transfer: StoredTransfer;
  files: StoredTransferFile[];
}

export function isPersistentTransferStorageConfigured(): boolean {
  return Boolean(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME);
}

export async function getStoredTransfer(id: string): Promise<StoredTransferWithFiles | null> {
  const transferRow = await queryOne(
    `SELECT id,owner_id,upload_token_hash,status,expires_in,expires_at,total_size,file_count,password_hash,download_count,created_at
     FROM transfers WHERE id = ? LIMIT 1`,
    [id]
  );

  if (!transferRow) return null;

  const transfer: StoredTransfer = {
    id: String(transferRow.id),
    owner_id: transferRow.owner_id ? String(transferRow.owner_id) : null,
    upload_token_hash: transferRow.upload_token_hash ? String(transferRow.upload_token_hash) : null,
    status: String(transferRow.status) as StoredTransfer['status'],
    expires_in: String(transferRow.expires_in) as StoredTransfer['expires_in'],
    expires_at: String(transferRow.expires_at),
    total_size: Number(transferRow.total_size),
    file_count: Number(transferRow.file_count),
    password_hash: transferRow.password_hash ? String(transferRow.password_hash) : null,
    download_count: Number(transferRow.download_count),
    created_at: String(transferRow.created_at),
  };

  const fileRows = await query(
    `SELECT id,transfer_id,object_key,multipart_upload_id,name,size,content_type,status,created_at
     FROM transfer_files WHERE transfer_id = ? ORDER BY created_at ASC`,
    [id]
  );

  const files: StoredTransferFile[] = fileRows.map((row) => ({
    id: String(row.id),
    transfer_id: String(row.transfer_id),
    object_key: String(row.object_key),
    multipart_upload_id: row.multipart_upload_id ? String(row.multipart_upload_id) : null,
    name: String(row.name),
    size: Number(row.size),
    content_type: String(row.content_type),
    status: String(row.status) as StoredTransferFile['status'],
    created_at: String(row.created_at),
  }));

  return { transfer, files };
}

export async function getStoredTransferMetadata(
  id: string
): Promise<TransferMetadataResponse | null> {
  const stored = await getStoredTransfer(id);
  if (!stored || stored.transfer.status !== 'complete') return null;

  const isExpired = Date.now() > new Date(stored.transfer.expires_at).getTime();
  return {
    id: stored.transfer.id,
    files: stored.files
      .filter((file) => file.status === 'complete')
      .map((file) => ({
        id: file.id,
        name: file.name,
        size: file.size,
        type: file.content_type,
      })),
    totalSize: stored.transfer.total_size,
    fileCount: stored.transfer.file_count,
    expiresIn: formatExpiryLabel(stored.transfer.expires_in),
    expiresAt: stored.transfer.expires_at,
    createdAt: stored.transfer.created_at,
    hasPassword: Boolean(stored.transfer.password_hash),
    downloadCount: stored.transfer.download_count,
    isExpired,
    downloadAllAvailable: false,
  };
}

export async function recordTransferDownload(id: string): Promise<boolean> {
  const result = await execute(
    `UPDATE transfers
     SET download_count = download_count + 1
     WHERE id = ? AND status = 'complete' AND expires_at > NOW()`,
    [id]
  );
  return result.affectedRows > 0;
}

export async function insertTransfer(data: {
  id: string;
  owner_id: string | null;
  upload_token_hash: string | null;
  status: string;
  expires_in: string;
  expires_at: string;
  total_size: number;
  file_count: number;
  password_hash: string | null;
}): Promise<void> {
  await execute(
    `INSERT INTO transfers (id,owner_id,upload_token_hash,status,expires_in,expires_at,total_size,file_count,password_hash,created_at)
     VALUES (?,?,?,?,?,?,?,?,?,NOW())`,
    [
      data.id,
      data.owner_id,
      data.upload_token_hash,
      data.status,
      data.expires_in,
      data.expires_at,
      data.total_size,
      data.file_count,
      data.password_hash,
    ]
  );
}

export async function insertTransferFile(data: {
  id: string;
  transfer_id: string;
  object_key: string;
  multipart_upload_id: string | null;
  name: string;
  size: number;
  content_type: string;
  status: string;
}): Promise<void> {
  await execute(
    `INSERT INTO transfer_files (id,transfer_id,object_key,multipart_upload_id,name,size,content_type,status,created_at)
     VALUES (?,?,?,?,?,?,?,?,NOW())`,
    [
      data.id,
      data.transfer_id,
      data.object_key,
      data.multipart_upload_id,
      data.name,
      data.size,
      data.content_type,
      data.status,
    ]
  );
}

export async function updateTransferFileStatus(fileId: string, status: string): Promise<void> {
  await execute(`UPDATE transfer_files SET status = ? WHERE id = ?`, [status, fileId]);
}

export async function getTransferFileStatuses(transferId: string): Promise<string[]> {
  const rows = await query(`SELECT status FROM transfer_files WHERE transfer_id = ?`, [transferId]);
  return rows.map((row) => String(row.status));
}

export async function updateTransferStatus(
  transferId: string,
  status: string,
  expiresAt: string,
  currentStatus: string
): Promise<void> {
  await execute(
    `UPDATE transfers SET status = ?, expires_at = ? WHERE id = ? AND status = ?`,
    [status, expiresAt, transferId, currentStatus]
  );
}
