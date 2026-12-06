import { queryOne } from './db';
import { hasActiveSubscription, PlanId } from './plans';

export async function getPlanForUser(userId: string | null): Promise<PlanId> {
  if (!userId) return 'free';

  const row = await queryOne(
    `SELECT status FROM subscriptions WHERE user_id = ? ORDER BY event_created_at DESC LIMIT 1`,
    [userId]
  );

  if (!row) return 'free';
  return hasActiveSubscription(String(row.status)) ? 'pro' : 'free';
}
