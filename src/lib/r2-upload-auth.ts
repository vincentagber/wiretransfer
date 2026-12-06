import { getAuthenticatedUser } from './auth';
import { verifyUploadToken } from './r2';
import type { StoredTransfer } from './r2-transfer-store';

export async function canManageUpload(
  transfer: StoredTransfer,
  request: Request
): Promise<boolean> {
  if (transfer.owner_id) {
    const user = await getAuthenticatedUser();
    if (user?.id === transfer.owner_id) return true;
  }

  const token = request.headers.get('x-upload-token');
  return Boolean(
    transfer.upload_token_hash &&
      token &&
      verifyUploadToken(token, transfer.upload_token_hash)
  );
}
