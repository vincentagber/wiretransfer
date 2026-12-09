/**
 * ============================================================
 * PROJECT: WireTransfer
 *
 * ORIGINAL AUTHOR: Vincent Agber
 * GITHUB: https://github.com/vincentagber
 * REPOSITORY: https://github.com/vincentagber/wiretransfer
 *
 * COPYRIGHT: © 2026 Vincent Agber
 * ALL RIGHTS RESERVED.
 *
 * This software is the intellectual property of Vincent Agber.
 *
 * Unauthorized reproduction, redistribution, or modification
 * of this software is prohibited except as expressly permitted
 * by the applicable licence or written authorization.
 *
 * For licensing and modification permissions, contact:
 * vincentagber74@gmail.com
 *
 * ============================================================
 */

import { promises as fs } from 'fs';
import path from 'path';

const STORAGE_ROOT = process.env.STORAGE_PATH || path.join(process.cwd(), 'storage', 'uploads');

export function isStorageConfigured(): boolean {
  return Boolean(process.env.STORAGE_PATH || true);
}

export function getStorageBucket(): string {
  return STORAGE_ROOT;
}

export function getStoragePath(objectKey: string): string {
  return path.join(STORAGE_ROOT, objectKey);
}

export async function ensureStorageDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

export async function createSignedUploadUrl(objectKey: string): Promise<{ url: string; token: string }> {
  const token = `tok_${Buffer.from(crypto.randomUUID().replace(/-/g, '')).toString('base64url')}`;
  const appUrl = process.env.APP_URL || '';
  const url = `${appUrl.replace(/\/$/, '')}/api/storage/upload/${encodeURIComponent(objectKey)}?token=${token}`;
  return { url, token };
}

export async function createSignedDownloadUrl(objectKey: string, expiresIn: number): Promise<string> {
  const appUrl = process.env.APP_URL || '';
  const token = `tok_${Buffer.from(crypto.randomUUID().replace(/-/g, '')).toString('base64url')}`;
  return `${appUrl.replace(/\/$/, '')}/api/storage/download/${encodeURIComponent(objectKey)}?token=${token}`;
}

export async function objectExists(objectKey: string): Promise<boolean> {
  try {
    const filePath = getStoragePath(objectKey);
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function uploadFile(objectKey: string, buffer: Uint8Array, contentType: string): Promise<void> {
  const filePath = getStoragePath(objectKey);
  await ensureStorageDir(path.dirname(filePath));
  await fs.writeFile(filePath, buffer);
}

export async function removeObject(objectKey: string): Promise<void> {
  try {
    await fs.unlink(getStoragePath(objectKey));
  } catch {
    // File may not exist
  }
}

export async function readFile(objectKey: string): Promise<{ buffer: Buffer; contentType: string }> {
  const filePath = getStoragePath(objectKey);
  const buffer = await fs.readFile(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = getContentType(ext);
  return { buffer, contentType };
}

function getContentType(ext: string): string {
  const types: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.zip': 'application/zip',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.csv': 'text/csv',
    '.txt': 'text/plain',
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.mp4': 'video/mp4',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
  };
  return types[ext] || 'application/octet-stream';
}
