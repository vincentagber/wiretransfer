import { NextResponse } from 'next/server';
import { removeObject } from '@/lib/storage';
import { getStoredTransfer, isPersistentTransferStorageConfigured } from '@/lib/r2-transfer-store';
import { execute, query } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'Cleanup job is not configured.' }, { status: 503 });
  }
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  if (!isPersistentTransferStorageConfigured()) {
    return NextResponse.json({ error: 'Storage is not configured.' }, { status: 503 });
  }

  try {
    const now = new Date();
    const abandonedBefore = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const rows = await query(
      `SELECT id FROM transfers
       WHERE status = 'expired'
          OR (status = 'complete' AND expires_at < ?)
          OR (status = 'uploading' AND created_at < ?)
       LIMIT 50`,
      [now.toISOString(), abandonedBefore.toISOString()]
    );

    const transferIds = rows.map((row) => String(row.id));
    for (const id of transferIds) {
      const stored = await getStoredTransfer(id);
      if (!stored) continue;

      for (const file of stored.files) {
        try {
          await removeObject(file.object_key);
        } catch (error) {
          console.error(`Failed to remove object ${file.object_key}:`, error);
        }
      }

      await execute(`DELETE FROM transfers WHERE id = ?`, [id]);
    }

    return NextResponse.json({ cleaned: transferIds.length });
  } catch (error) {
    console.error('Unable to clean expired transfers:', error);
    return NextResponse.json(
      { error: 'Could not clean expired transfers.' },
      { status: 500 }
    );
  }
}
