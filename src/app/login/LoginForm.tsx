'use client';

import React, { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Mail, Loader2, Lock } from 'lucide-react';
import { apiUrl } from '@/lib/api-url';

interface LoginFormProps {
  nextPath: string;
  authError: string | null;
}

export default function LoginForm({ nextPath, authError }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    authError ? 'Invalid email or password. Please try again.' : null
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSending(true);

    try {
      const response = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Invalid email or password.');
      }

      router.push(nextPath);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not sign in. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="w-full max-w-[440px] animate-subtle-in">
      <Link
        href="/plans"
        className="mb-6 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-[#002342] transition-colors hover:text-[#0073b9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to plans
      </Link>

      <section
        aria-labelledby="login-title"
        className="rounded-3xl border border-[#d5d9db] bg-white p-6 text-[#002342] shadow-[0_24px_64px_-32px_rgba(0,35,66,0.24)] sm:p-8"
      >
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-[#0073b9]/20 bg-[#0073b9]/10 text-[#0073b9]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 id="login-title" className="text-xl font-semibold tracking-tight">
          Sign in to manage your plan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#002342]">
          Enter your email and password to sign in.
        </p>

        <form onSubmit={handleSubmit} className="mt-6">
          <label htmlFor="account-email" className="mb-1.5 block text-xs font-medium text-[#002342]">
            Email address
          </label>
          <input
            id="account-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="h-11 w-full rounded-xl border border-[#d5d9db] bg-[#d5d9db] px-3.5 text-sm text-[#002342] placeholder:text-[#002342] transition-colors focus:border-[#0073b9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0073b9]/20"
          />

          <label htmlFor="account-password" className="mt-4 block text-xs font-medium text-[#002342]">
            Password
          </label>
          <input
            id="account-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            className="h-11 w-full rounded-xl border border-[#d5d9db] bg-[#d5d9db] px-3.5 text-sm text-[#002342] placeholder:text-[#002342] transition-colors focus:border-[#0073b9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0073b9]/20"
          />

          {errorMessage && (
            <p role="alert" className="mt-3 text-sm text-[#002342]">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSending || !email.trim() || !password.trim()}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0073b9] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#002342] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Signing in…
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
