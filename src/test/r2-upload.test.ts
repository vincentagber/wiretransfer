import { afterEach, describe, expect, it, vi } from 'vitest';
import { uploadR2Transfer } from '@/lib/r2-upload';

function jsonResponse(body: unknown) {
  return {
    ok: true,
    json: async () => body,
  };
}

describe('signed URL upload', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uploads whole file via signed URL and completes', async () => {
    const uploadedBytes: number[] = [];
    const uploadTokens: string[] = [];
    let completionPayload: unknown;

    class MockXMLHttpRequest {
      status = 200;
      upload = { addEventListener: vi.fn() };
      private listeners = new Map<string, Array<() => void>>();
      private body: Blob | null = null;

      open = vi.fn();

      addEventListener(type: string, callback: () => void) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(callback);
        this.listeners.set(type, listeners);
      }

      send(body: Blob) {
        this.body = body;
        uploadedBytes.push(body.size);
        this.listeners.get('load')?.forEach((callback) => callback());
      }
    }

    const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null;
      const headers = init?.headers as Record<string, string> | undefined;
      if (headers?.['x-upload-token']) uploadTokens.push(headers['x-upload-token']);

      if (input === '/api/transfers/prepare') {
        return jsonResponse({
          id: 'wt_example',
          uploadToken: 'upload-secret',
          files: [
            {
              id: 'file_example',
              name: 'sample.bin',
              size: 5,
              type: 'application/octet-stream',
              uploadUrl: 'https://storage.example/upload/file_example',
            },
          ],
        });
      }
      if (input.endsWith('/complete')) {
        completionPayload = body;
        return jsonResponse({
          id: 'wt_example',
          fileCount: 1,
          totalSize: 5,
          expiresIn: '1 Week',
          expiresAt: '2026-12-11T00:00:00.000Z',
          hasPassword: false,
        });
      }
      throw new Error(`Unexpected request: ${input}`);
    });

    vi.stubGlobal('XMLHttpRequest', MockXMLHttpRequest);
    vi.stubGlobal('fetch', fetchMock);

    const result = await uploadR2Transfer([new File(['12345'], 'sample.bin')], {
      expiresIn: '1-week',
      signal: new AbortController().signal,
    });

    expect(result.id).toBe('wt_example');
    expect(uploadedBytes).toEqual([5]);
    expect(uploadTokens).toEqual(['upload-secret']);
    expect(completionPayload).toEqual({
      files: [{ id: 'file_example' }],
    });
  });
});
