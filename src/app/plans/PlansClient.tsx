'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Crown, CreditCard, Loader2 } from 'lucide-react';
import { formatBytes } from '@/lib/formatters';
import type { BachsCurrencyCode } from '@/lib/currencies';
import { apiUrl } from '@/lib/api-url';
import {
  BACHS_CURRENCIES,
  DEFAULT_RECURRING_CURRENCY,
} from '@/lib/currencies';
import { PLANS, getOneTimePrice } from '@/lib/plans';

interface PlansClientProps {
  email: string | null;
  currentPlan: 'free' | 'pro';
  billingError: boolean;
}

export default function PlansClient({
  email,
  currentPlan,
  billingError,
}: PlansClientProps) {
  const router = useRouter();
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    billingError ? 'We could not load your plan. Please refresh and try again.' : null
  );
  const [selectedCurrency, setSelectedCurrency] = useState<BachsCurrencyCode>(DEFAULT_RECURRING_CURRENCY);
  const proPlan = PLANS.pro;
  const selectedPrice = getOneTimePrice(proPlan, selectedCurrency);
  const isRecurringCurrency = selectedCurrency === DEFAULT_RECURRING_CURRENCY;
  const checkoutType = isRecurringCurrency ? 'subscription' : 'one_time';

  const startCheckout = async (type: 'subscription' | 'one_time', currency: BachsCurrencyCode) => {
    if (!email) {
      router.push('/login?next=%2Fplans');
      return;
    }

    setIsStartingCheckout(true);
    setErrorMessage(null);
    try {
      const response = await fetch(apiUrl('/api/billing/checkout'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: 'pro', type, currency }),
      });
      const data: { checkoutUrl?: string; error?: string } = await response.json();
      if (!response.ok || !data.checkoutUrl) {
        throw new Error(data.error || 'Could not start checkout.');
      }

      window.location.assign(data.checkoutUrl);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not start checkout. Please try again.'
      );
      setIsStartingCheckout(false);
    }
  };

  return (
    <div className="w-full max-w-[920px] mx-auto py-5 sm:py-8 animate-subtle-in">
      <div className="mb-7 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-[#002342] transition-colors hover:text-[#0073b9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to transfer
        </Link>
        {email ? (
          <span className="hidden max-w-[240px] truncate text-xs text-[#002342] sm:inline">
            Signed in as {email}
          </span>
        ) : (
          <Link
            href="/login?next=%2Fplans"
            className="text-sm font-semibold text-[#0073b9] hover:underline underline-offset-4"
          >
            Sign in
          </Link>
        )}
      </div>

      <header className="mx-auto mb-8 max-w-[620px] text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#0073b9]/20 bg-[#0073b9]/10 text-[#0073b9]">
          <Crown className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#0073b9]">
          Plans for every transfer
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#002342] sm:text-3xl">
          Send the files you need to send.
        </h1>
        <p className="mx-auto mt-3 max-w-[510px] text-sm leading-relaxed text-[#002342]">
          Keep using WireTransfer for free, or upgrade when your files need more room.
        </p>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="mx-auto mb-5 max-w-[740px] rounded-xl border border-[#d5d9db] bg-[#e1d7ca] px-4 py-3 text-sm text-[#002342]"
        >
          {errorMessage}
        </div>
      )}

      <div className="mx-auto mb-6 max-w-[920px]">
        <div
          aria-label="Plan currency"
          className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#d5d9db] bg-white p-1 [scrollbar-width:thin]"
          role="radiogroup"
        >
          <span className="shrink-0 pl-3 text-xs font-medium text-[#002342]">
            Currency
          </span>
          {Object.values(BACHS_CURRENCIES).map((currency) => {
            const isSelected = currency.code === selectedCurrency;
            return (
              <label
                key={currency.code}
                className={`relative inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-[#002342] text-white shadow-sm'
                    : 'text-[#002342] hover:bg-[#d5d9db] hover:text-[#002342]'
                }`}
              >
                <input
                  className="peer sr-only"
                  type="radio"
                  name="plan-currency"
                  value={currency.code}
                  checked={isSelected}
                  onChange={() => setSelectedCurrency(currency.code)}
                />
                <span aria-hidden="true">{currency.flag}</span>
                <span>{currency.code}</span>
                <span className="pointer-events-none absolute inset-0 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-[#0073b9] peer-focus-visible:ring-offset-1" />
              </label>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
        <section
          aria-labelledby="free-plan-title"
          className="flex flex-col rounded-2xl border border-[#d5d9db] bg-white p-5 shadow-[0_12px_36px_-24px_rgba(0,35,66,0.22)] sm:p-6"
        >
          <div>
            <p className="text-sm font-semibold text-[#002342]">For getting started</p>
            <h2 id="free-plan-title" className="mt-1 text-lg font-semibold tracking-tight">
              {PLANS.free.name}
            </h2>
            <p className="mt-3 flex items-baseline gap-1">
              <span className="text-3xl font-semibold tracking-tight">$0</span>
              <span className="text-sm text-[#002342]">always free</span>
            </p>
          </div>

          <ul className="my-6 flex flex-1 flex-col gap-3 border-t border-[#d5d9db]/70 pt-5 text-sm text-[#002342]">
            <PlanFeature>{formatBytes(PLANS.free.maxFileSizeBytes)} per file</PlanFeature>
            <PlanFeature>{formatBytes(PLANS.free.maxTransferSizeBytes)} per transfer</PlanFeature>
            <PlanFeature>{PLANS.free.expiryDays}-day transfer expiry</PlanFeature>
            <PlanFeature>Password protection</PlanFeature>
          </ul>

          <Link
            href="/"
            className={`inline-flex h-11 w-full items-center justify-center rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60 ${
              currentPlan === 'free'
                ? 'border-[#d5d9db] bg-[#d5d9db] text-[#002342]'
                : 'border-[#d5d9db] text-[#002342] hover:bg-[#d5d9db]'
            }`}
          >
            {currentPlan === 'free' ? 'Current plan' : 'Back to transfers'}
          </Link>
        </section>

        <section
          aria-labelledby="pro-plan-title"
          className="relative flex flex-col rounded-2xl border border-[#0073b9]/45 bg-white p-5 shadow-[0_18px_48px_-28px_rgba(0,115,185,0.32)] sm:p-6"
        >
          <span className="absolute right-5 top-5 rounded-full bg-[#0073b9]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0073b9]">
            Larger transfers
          </span>
          <div>
            <p className="text-sm font-semibold text-[#002342]">For sending more</p>
            <h2 id="pro-plan-title" className="mt-1 text-lg font-semibold tracking-tight">
              {PLANS.pro.name}
            </h2>
            <p aria-live="polite" className="mt-3 flex items-baseline gap-1">
              <span className="text-3xl font-semibold tracking-tight">
                {selectedPrice
                  ? `${selectedPrice.symbol}${selectedPrice.amount.toLocaleString()}`
                  : '—'}
              </span>
              <span className="text-sm text-[#002342]">
                {isRecurringCurrency ? '/ month' : 'one-time'}
              </span>
            </p>
          </div>

          <ul className="my-6 flex flex-1 flex-col gap-3 border-t border-[#d5d9db]/70 pt-5 text-sm text-[#002342]">
            <PlanFeature>{formatBytes(PLANS.pro.maxFileSizeBytes)} per file</PlanFeature>
            <PlanFeature>{formatBytes(PLANS.pro.maxTransferSizeBytes)} per transfer</PlanFeature>
            <PlanFeature>{PLANS.pro.expiryDays}-day transfer expiry</PlanFeature>
            <PlanFeature>Password protection</PlanFeature>
          </ul>

          <button
            type="button"
            onClick={() => startCheckout(checkoutType, selectedCurrency)}
            disabled={
              isStartingCheckout ||
              billingError ||
              currentPlan === 'pro' ||
              !selectedPrice
            }
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0073b9] px-4 text-sm font-semibold text-white shadow-cta transition-colors hover:bg-[#002342] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isStartingCheckout ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Opening secure checkout…</span>
              </>
            ) : currentPlan === 'pro' ? (
              'Pro plan active'
            ) : (
              <>
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                Choose Pro ({selectedCurrency})
              </>
            )}
          </button>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-[#002342]">
            Secure {isRecurringCurrency ? 'recurring' : 'one-time'} checkout powered by Bachs.
          </p>
        </section>
      </div>

      <p className="mx-auto mt-6 max-w-[700px] text-center text-xs leading-relaxed text-[#002342]">
        Pro access starts after Bachs confirms your{' '}
        {isRecurringCurrency ? 'subscription' : 'one-time payment'}. You can close checkout without
        being charged.
      </p>
    </div>
  );
}

function PlanFeature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0073b9]" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}
