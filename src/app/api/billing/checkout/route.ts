import { Bachs } from '@bachs/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getPlan } from '@/lib/plans';
import {
  BACHS_CURRENCIES,
  DEFAULT_RECURRING_CURRENCY,
  type BachsCurrencyCode,
} from '@/lib/currencies';

export const runtime = 'nodejs';

type CheckoutType = 'subscription' | 'one_time';

function isCheckoutType(value: unknown): value is CheckoutType {
  return value === 'subscription' || value === 'one_time';
}

function isSupportedCurrency(value: unknown): value is BachsCurrencyCode {
  return typeof value === 'string' && value in BACHS_CURRENCIES;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();
    if (!user?.email) {
      return NextResponse.json(
        { error: 'Sign in before choosing a paid plan.' },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      plan?: string;
      type?: CheckoutType;
      currency?: BachsCurrencyCode;
    };
    if (body.plan !== 'pro') {
      return NextResponse.json({ error: 'Unknown plan.' }, { status: 400 });
    }

    const type: CheckoutType = isCheckoutType(body.type) ? body.type : 'subscription';

    const plan = getPlan('pro');

    const currency: BachsCurrencyCode =
      type === 'subscription' ? DEFAULT_RECURRING_CURRENCY : (isSupportedCurrency(body.currency) ? body.currency : DEFAULT_RECURRING_CURRENCY);

    const apiKey = process.env.BACHS_API_KEY;
    const productId = process.env.BACHS_PRO_MONTHLY_PRODUCT_ID;
    if (!apiKey || !productId) {
      return NextResponse.json(
        { error: 'Bachs checkout is not configured. Add the API key and Pro product ID.' },
        { status: 503 }
      );
    }

    const bachs = new Bachs({ apiKey });
    const appUrl = process.env.APP_URL;
    const currencyConfig = BACHS_CURRENCIES[currency];

    const oneTimePrice = type === 'one_time' ? plan.oneTimePrices.find((p) => p.currency === currency) : null;

    const checkout = await bachs.checkoutSessions.create(
      {
        product_cart: [{ product_id: productId, quantity: 1 }],
        customer: { email: user.email, name: user.email },
        billing_currency: currency,
        metadata: {
          user_id: user.id,
          plan: 'pro',
          type,
          currency,
          ...(oneTimePrice ? { one_time_amount: String(oneTimePrice.amount) } : {}),
        },
        ...(appUrl && !/localhost|127\.0\.0\.1/.test(new URL(appUrl).hostname)
          ? {
              success_url: `${appUrl.replace(/\/$/, '')}/billing/complete`,
              cancel_url: `${appUrl.replace(/\/$/, '')}/plans`,
            }
          : {}),
      },
      { idempotencyKey: `checkout-${user.id}-${type}-${currency}-${crypto.randomUUID()}` }
    );

    return NextResponse.json({
      checkoutUrl: checkout.checkout_url,
      currency,
      type,
      currencySymbol: currencyConfig.symbol,
      ...(oneTimePrice ? { oneTimeAmount: oneTimePrice.amount } : {}),
    });
  } catch (error) {
    console.error('Unable to create Bachs checkout:', error);
    return NextResponse.json(
      { error: 'Could not start checkout. Please try again.' },
      { status: 502 }
    );
  }
}
