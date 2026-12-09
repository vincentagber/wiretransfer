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

import type { ExpiryOption } from './types';
import type { CreateTransferResponse, UploadProgressState } from './upload';
import { apiUrl } from './api-url';

interface PreparedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadUrl: string;
}

interface PreparedTransfer {
  id: string;
  files: PreparedFile[];
  uploadToken: string | null;
}

function getErrorMessage(body: unknown, fallback: string): string {
  if (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof body.error === 'string'
  ) {
    return body.error;
  }
  return fallback;
}

async function postJson<T>(
  url: string,
  body: unknown,
  options: { signal: AbortSignal; uploadToken: string | null }
): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(options.uploadToken ? { 'x-upload-token': options.uploadToken } : {}),
    },
    body: JSON.stringify(body),
    signal: options.signal,
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(getErrorMessage(result, `Request failed (HTTP ${response.status}).`));
  }
  return result as T;
}

function uploadWholeFile(
  url: string,
  blob: Blob,
  signal: AbortSignal,
  onProgress: (loaded: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Upload cancelled', 'AbortError'));
      return;
    }

    const xhr = new XMLHttpRequest();
    const cleanup = () => signal.removeEventListener('abort', handleAbort);
    const handleAbort = () => xhr.abort();
    signal.addEventListener('abort', handleAbort, { once: true });

    xhr.open('PUT', url, true);
    xhr.upload.addEventListener('progress', (event) => {
      onProgress(Math.min(event.loaded, blob.size));
    });
    xhr.addEventListener('load', () => {
      cleanup();
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(`Storage rejected the file upload (HTTP ${xhr.status}).`));
        return;
      }
      onProgress(blob.size);
      resolve();
    });
    xhr.addEventListener('error', () => {
      cleanup();
      reject(new Error('Network error while uploading the file. Check your connection.'));
    });
    xhr.addEventListener('abort', () => {
      cleanup();
      reject(new DOMException('Upload cancelled', 'AbortError'));
    });
    xhr.send(blob);
  });
}

export async function uploadR2Transfer(
  files: File[],
  options: {
    expiresIn: ExpiryOption;
    password?: string;
    signal: AbortSignal;
    onProgress?: (state: UploadProgressState) => void;
  }
): Promise<CreateTransferResponse> {
  const { signal, onProgress } = options;
  const totalBytes = files.reduce((total, file) => total + file.size, 0);
  const prepared = await postJson<PreparedTransfer>(
    apiUrl('/api/transfers/prepare'),    {
      files: files.map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
      })),
      expiresIn: options.expiresIn,
      password: options.password,
    },
    { signal, uploadToken: null }
  );

  const progressByPart = new Map<string, number>();
  const reportProgress = (phase: UploadProgressState['phase']) => {
    const loadedBytes = Array.from(progressByPart.values()).reduce((sum, loaded) => sum + loaded, 0);
    onProgress?.({
      phase,
      percentage:
        phase === 'complete'
          ? 100
          : Math.min(99, Math.round((loadedBytes / totalBytes) * 100)),
      loadedBytes: Math.min(loadedBytes, totalBytes),
      totalBytes,
    });
  };

  for (let fileIndex = 0; fileIndex < prepared.files.length; fileIndex++) {
    const preparedFile = prepared.files[fileIndex];
    const sourceFile = files[fileIndex];

    progressByPart.set(preparedFile.id, 0);
    reportProgress('uploading');

    if (preparedFile.uploadUrl) {
      await uploadWholeFile(preparedFile.uploadUrl, sourceFile, signal, (loaded) => {
        progressByPart.set(preparedFile.id, loaded);
        reportProgress('uploading');
      });
    }
  }

  reportProgress('processing');
  const result = await postJson<CreateTransferResponse>(
    apiUrl(`/api/transfers/${prepared.id}/complete`),
    {
      files: prepared.files.map((file) => ({ id: file.id })),
    },
    { signal, uploadToken: prepared.uploadToken }
  );
  reportProgress('complete');
  return result;
}
