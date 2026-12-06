import { BachsWebhookError, webhooks, type WebhookEvent } from '@bachs/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { execute, queryOne } from '@/lib/db';

export const runtime = 'nodejs';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function getSubscriptionFields(event: WebhookEvent) {
  const data = event.data;
  const metadata = isRecord(data.metadata) ? data.metadata : null;
  const customer = isRecord(data.customer) ? data.customer : null;
  const userId = getString(metadata?.user_id);
  const subscriptionId = getString(data.subscription_id) ?? getString(data.id);
  const productId = getString(data.product_id);
  const status =
    event.type === 'customer.subscription.deleted'
      ? 'canceled'
      : getString(data.status);
  if (!userId || !subscriptionId || !productId || !status) return null;

  return {
    userId,
    subscriptionId,
    productId,
    status,
    customerId: getString(customer?.customer_id),
    currentPeriodEnd: getString(data.current_period_end),
    cancelAtPeriodEnd: data.cancel_at_period_end === true,
  };
}

export async function POST(request: NextRequest) {
  const secret = process.env.BACHS_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 503 });
  }

  const rawBody = await request.text();
  let event: WebhookEvent;
  try {
    event = webhooks.constructEvent(rawBody, request.headers, secret);
  } catch (error) {
    if (error instanceof BachsWebhookError) {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
    }
    throw error;
  }

  if (
    event.type !== 'customer.subscription.created' &&
    event.type !== 'customer.subscription.updated' &&
    event.type !== 'customer.subscription.deleted'
  ) {
    return NextResponse.json({ received: true });
  }

  const subscription = getSubscriptionFields(event);
  if (!subscription) {
    return NextResponse.json(
      { error: 'Subscription event is missing required fields.' },
      { status: 400 }
    );
  }

  const expectedProductId = process.env.BACHS_PRO_MONTHLY_PRODUCT_ID;
  if (!expectedProductId) {
    return NextResponse.json({ error: 'Pro product is not configured.' }, { status: 503 });
  }
  if (subscription.productId !== expectedProductId) {
    console.error('Ignoring Bachs subscription event for an unconfigured product.');
    return NextResponse.json({ received: true });
  }

  try {
    // Record the webhook event (idempotent)
    const existing = await queryOne(
      `SELECT event_id FROM billing_webhook_events WHERE event_id = ? LIMIT 1`,
      [event.id]
    );
    if (existing) {
      return NextResponse.json({ received: true });
    }

    await execute(
      `INSERT INTO billing_webhook_events (event_id, event_type, event_created_at, processed_at)
       VALUES (?, ?, ?, NOW())`,
      [event.id, event.type, event.created_at]
    );

    // Upsert subscription only if the new event is newer
    const current = await queryOne(
      `SELECT event_created_at FROM subscriptions WHERE user_id = ? LIMIT 1`,
      [subscription.userId]
    );

    if (current && new Date(String(current.event_created_at)) >= new Date(event.created_at)) {
      return NextResponse.json({ received: true });
    }

    await execute(
      `INSERT INTO subscriptions (user_id, bachs_customer_id, bachs_subscription_id, bachs_product_id, status, current_period_end, cancel_at_period_end, event_created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         bachs_customer_id = VALUES(bachs_customer_id),
         bachs_subscription_id = VALUES(bachs_subscription_id),
         bachs_product_id = VALUES(bachs_product_id),
         status = VALUES(status),
         current_period_end = VALUES(current_period_end),
         cancel_at_period_end = VALUES(cancel_at_period_end),
         event_created_at = VALUES(event_created_at)`,
      [
        subscription.userId,
        subscription.customerId,
        subscription.subscriptionId,
        subscription.productId,
        subscription.status,
        subscription.currentPeriodEnd,
        subscription.cancelAtPeriodEnd ? 1 : 0,
        event.created_at,
      ]
    );

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Unable to persist Bachs subscription event:', error);
    return NextResponse.json(
      { error: 'Subscription event could not be processed.' },
      { status: 500 }
    );
  }
}
