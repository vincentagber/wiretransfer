'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, RotateCw } from 'lucide-react';
import { apiUrl } from '@/lib/api-url';

export default function BillingCompleteClient() {
  const [isChecking, setIsChecking] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const checkStatus = async () => {
    setIsChecking(true);
    setErrorMessage(null);
    try {
      const response = await fetch(apiUrl('/api/billing/status'), { cache: 'no-store' });
      const data: { plan?: string; error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not verify your subscription.');
      setIsPro(data.plan === 'pro');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not verify your subscription.'
      );
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    void checkStatus();
  }, []);

  return (
    <section
      aria-labelledby="billing-complete-title"
      className="w-full max-w-[480px] rounded-3xl border border-[#d5d9db] bg-white p-6 text-center text-[#002342] shadow-[0_24px_64px_-32px_rgba(0,35,66,0.24)] sm:p-8"
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#0073b9]/20 bg-[#0073b9]/10 text-[#0073b9]">
        {isPro ? (
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        )}
      </div>
      <h1 id="billing-complete-title" className="text-xl font-semibold tracking-tight">
        {isPro ? 'Pro is ready' : 'Confirming your plan'}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[#002342]">
        {isPro
          ? 'Your subscription is active. Return to WireTransfer to send your larger file.'
          : 'We’re waiting for Bachs to confirm payment. Access is enabled only after confirmation.'}
      </p>

      {errorMessage && (
        <p role="alert" className="mt-4 text-sm text-[#002342]">
          {errorMessage}
        </p>
      )}

      {isPro ? (
        <Link
          href="/"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0073b9] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#002342] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9] focus-visible:ring-offset-2"
        >
          Continue to transfer
        </Link>
      ) : (
        <button
          type="button"
          onClick={checkStatus}
          disabled={isChecking}
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#d5d9db] bg-white px-4 text-sm font-semibold text-[#002342] transition-colors hover:bg-[#d5d9db] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60 disabled:cursor-wait disabled:opacity-50"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          Check again
        </button>
      )}
    </section>
  );
}
