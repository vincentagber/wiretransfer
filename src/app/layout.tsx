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

import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import NetworkGridBackground from '@/components/NetworkGridBackground';
import Link from 'next/link';
import {
  Clock3,
  CreditCard,
  Files,
  Globe,
  LockKeyhole,
  LogIn,
  Sparkles,
} from 'lucide-react';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'WireTransfer — Fast & Secure Ephemeral File Sharing',
  description: 'Share files up to 2 GB per file (3 GB per transfer) on Free, or 10 GB per file (20 GB per transfer) with Pro, with optional password protection and custom expiration times.',
  icons: {
    icon: '/wiretransfer-icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
        <body className="bg-white text-[#002342] min-h-screen flex flex-col justify-between font-sans selection:bg-[#0073b9] selection:text-white overflow-x-hidden">
        <NetworkGridBackground />

        {/* Clean Top Navigation Bar */}
        <header className="relative z-20 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-2 flex items-center justify-between gap-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white whitespace-nowrap shrink-0"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#002342] shadow-sm transition-transform duration-150 group-hover:scale-[1.03]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  d="M4.5 8.5L8.5 17.5L12 10.5L15.5 17.5L19.5 7.5"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 6.5H20.25V10.75"
                  stroke="#0073b9"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-[18px] sm:text-[19px] font-bold tracking-tight text-[#002342] leading-none">
              Wire<span className="text-[#0073b9]">Transfer</span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[#002342] md:flex"
          >
            <Link
              href="/#features"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#0073b9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Features
            </Link>
            <Link
              href="/#how-it-works"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#0073b9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
            >
              <Clock3 className="h-4 w-4" aria-hidden="true" />
              How it works
            </Link>
            <Link
              href="/plans"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#0073b9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Plans
            </Link>
          </nav>

          <div className="inline-flex items-center gap-2 text-xs text-[#002342] whitespace-nowrap shrink-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#0073b9]/25 bg-[#0073b9]/10">
              <LockKeyhole className="h-3.5 w-3.5 text-[#0073b9]" strokeWidth={2.2} />
            </span>
            <span className="hidden sm:inline">End-to-end encrypted</span>
            <span className="sm:hidden">Encrypted</span>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-4 sm:py-8">
          {children}
        </main>

        <footer className="relative z-20 mt-auto w-full overflow-hidden bg-[#002342] px-5 pb-4 pt-8 text-[#d5d9db] sm:px-8 sm:pt-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70 [background-image:linear-gradient(to_right,rgba(213,217,219,0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgba(213,217,219,0.09)_1px,transparent_1px)] [background-size:36px_36px]"
          />
          <div className="relative mx-auto max-w-6xl">
            <div className="grid gap-10 border-b border-white/10 pb-9 md:grid-cols-[minmax(0,1.15fr)_2fr]">
              <div className="max-w-sm">
                <Link
                  href="/"
                  className="inline-flex rounded-lg text-xl font-bold tracking-tight text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
                >
                  Wire<span className="text-[#0073b9]">Transfer</span>
                </Link>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#d5d9db]">
                  A simpler way to send large files and finish the handoff.
                </p>
              </div>
              <nav aria-label="Footer navigation">
                <div className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3">
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white">
                      Product
                    </h2>
                    <ul className="mt-4 space-y-3 text-sm text-[#d5d9db]">
                      <li>
                        <Link
                          className="inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
                          href="/#send-files"
                        >
                          <Files className="h-4 w-4" aria-hidden="true" />
                          Send files
                        </Link>
                      </li>
                      <li>
                        <Link
                          className="inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
                          href="/#how-it-works"
                        >
                          <Clock3 className="h-4 w-4" aria-hidden="true" />
                          How it works
                        </Link>
                      </li>
                      <li>
                        <Link
                          className="inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
                          href="/#features"
                        >
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                          Features
                        </Link>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white">
                      Plans
                    </h2>
                    <ul className="mt-4 space-y-3 text-sm text-[#d5d9db]">
                      <li>
                        <Link
                          className="inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
                          href="/plans"
                        >
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                          Free and Pro
                        </Link>
                      </li>
                      <li>
                        <Link
                          className="inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
                          href="/#supported-payments"
                        >
                          <Globe className="h-4 w-4" aria-hidden="true" />
                          Payment countries
                        </Link>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-white">
                      Account
                    </h2>
                    <ul className="mt-4 space-y-3 text-sm text-[#d5d9db]">
                      <li>
                        <Link
                          className="inline-flex items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
                          href="/login"
                        >
                          <LogIn className="h-4 w-4" aria-hidden="true" />
                          Sign in
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>
              </nav>
            </div>
            <p className="border-b border-white/10 py-5 text-center text-xs tracking-wide text-[#d5d9db]">
              © 2026 WireTransfer. All rights reserved.
            </p>
            <Link
              href="/"
              aria-label="WireTransfer home"
              className="mx-auto mt-8 flex w-fit max-w-full items-center justify-center whitespace-nowrap rounded-lg text-[clamp(2.5rem,12vw,10rem)] font-bold leading-[0.85] tracking-[-0.09em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9] focus-visible:ring-offset-4 focus-visible:ring-offset-[#002342]"
            >
              {Array.from('WireTransfer').map((letter, index) => (
                <span
                  key={`${letter}-${index}`}
                  aria-hidden="true"
                  className="footer-wordmark-letter"
                >
                  {letter}
                </span>
              ))}
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
