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

import { CreateTransferPayload } from './types';
import { apiUrl } from './api-url';

export type UploadPhase = 'reading' | 'uploading' | 'processing' | 'complete';

export interface UploadProgressState {
  phase: UploadPhase;
  percentage: number;
  loadedBytes: number;
  totalBytes: number;
}

export interface CreateTransferResponse {
  id: string;
  fileCount: number;
  totalSize: number;
  expiresIn: string;
  expiresAt: string;
  hasPassword: boolean;
}

/**
 * Clamp a numeric percentage strictly within 0..100.
 */
export function clampPercentage(value: number): number {
  if (!Number.isFinite(value) || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Compute upload percentage from standard ProgressEvent byte counts.
 */
export function calculateProgressPercentage(
  loaded: number,
  total: number,
  lengthComputable = true
): number {
  if (!lengthComputable || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  if (!Number.isFinite(loaded) || loaded <= 0) {
    return 0;
  }
  return clampPercentage((loaded / total) * 100);
}

/**
 * Read a browser File as base64 using standard FileReader API with progress events.
 */
export function readFileAsBase64WithProgress(
  file: File,
  onProgress?: (loaded: number, total: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onprogress = (event: ProgressEvent<FileReader>) => {
      if (onProgress) {
        const total = event.lengthComputable && event.total > 0 ? event.total : file.size;
        onProgress(Math.min(event.loaded, total), total);
      }
    };

    reader.onload = () => {
      if (onProgress) {
        onProgress(file.size, file.size);
      }
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };

    reader.onerror = () => {
      reject(reader.error || new Error(`Failed to read file "${file.name}"`));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Upload a transfer payload using XMLHttpRequest so standard browser
 * `xhr.upload.onprogress` ProgressEvents drive real-time upload progress.
 */
export function uploadTransferWithProgress(
  payload: CreateTransferPayload,
  options: {
    endpoint?: string;
    onProgress?: (state: UploadProgressState) => void;
    signal?: AbortSignal;
  } = {}
): Promise<CreateTransferResponse> {
  const { endpoint = apiUrl('/api/transfers'), onProgress, signal } = options;

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Upload cancelled', 'AbortError'));
      return;
    }

    const xhr = new XMLHttpRequest();
    const serialized = JSON.stringify(payload);
    const fallbackTotalBytes = new Blob([serialized]).size;

    const handleAbort = () => {
      xhr.abort();
    };

    const cleanup = () => {
      if (signal) {
        signal.removeEventListener('abort', handleAbort);
      }
    };

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    xhr.open('POST', endpoint, true);
    xhr.setRequestHeader('Content-Type', 'application/json');

    xhr.upload.addEventListener('loadstart', () => {
      onProgress?.({
        phase: 'uploading',
        percentage: 0,
        loadedBytes: 0,
        totalBytes: fallbackTotalBytes,
      });
    });

    xhr.upload.addEventListener('progress', (event: ProgressEvent) => {
      const total = event.lengthComputable && event.total > 0 ? event.total : fallbackTotalBytes;
      const loaded = Math.min(event.loaded, total);
      // Reserve final 1% for server response processing until xhr.load completes
      const rawPct = calculateProgressPercentage(loaded, total, true);
      const percentage = Math.min(99, rawPct);

      onProgress?.({
        phase: 'uploading',
        percentage,
        loadedBytes: loaded,
        totalBytes: total,
      });
    });

    xhr.upload.addEventListener('load', () => {
      onProgress?.({
        phase: 'processing',
        percentage: 99,
        loadedBytes: fallbackTotalBytes,
        totalBytes: fallbackTotalBytes,
      });
    });

    xhr.addEventListener('load', () => {
      cleanup();

      let parsed: any = null;
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed) {
        onProgress?.({
          phase: 'complete',
          percentage: 100,
          loadedBytes: fallbackTotalBytes,
          totalBytes: fallbackTotalBytes,
        });
        resolve(parsed as CreateTransferResponse);
        return;
      }

      const errorMsg =
        (parsed && typeof parsed.error === 'string' && parsed.error) ||
        `Failed to create transfer session (HTTP ${xhr.status || 500})`;
      reject(new Error(errorMsg));
    });

    xhr.addEventListener('error', () => {
      cleanup();
      reject(new Error('Network error occurred while uploading files.'));
    });

    xhr.addEventListener('abort', () => {
      cleanup();
      reject(new DOMException('Upload cancelled', 'AbortError'));
    });

    xhr.send(serialized);
  });
}
