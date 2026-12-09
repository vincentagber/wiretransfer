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
