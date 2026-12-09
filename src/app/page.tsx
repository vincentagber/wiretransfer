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

import { ChevronRight, Clock3, Files, LockKeyhole } from 'lucide-react';
import TransferCard from '@/components/TransferCard';
import { BACHS_SUPPORTED_COUNTRIES } from '@/lib/currencies';
import { formatBytes } from '@/lib/formatters';
import { PLANS } from '@/lib/plans';

const transferSteps = [
  {
    title: 'Add files',
    description: 'Choose files from your device or drag them into the transfer.',
  },
  {
    title: 'Set access',
    description: 'Choose an expiry and add a password when you need one.',
  },
  {
    title: 'Share one link',
    description: 'Copy the link or let recipients open it with a QR code.',
  },
];

export default function HomePage() {
  return (
    <div className="w-full max-w-6xl mx-auto py-5 sm:py-8">
      <section id="send-files" aria-labelledby="home-title" className="scroll-mt-24">
        <header className="mx-auto mb-7 max-w-[660px] text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#0073b9]">
            For freelancers, teams, and client handoffs
          </p>
          <h1
            id="home-title"
            className="text-3xl font-semibold tracking-tight text-[#002342] sm:text-4xl"
          >
            Send big files. Keep it simple.
          </h1>
          <p className="mx-auto mt-3 max-w-[560px] text-sm leading-relaxed text-[#002342]">
            Choose your files, set an expiry, and share one link with the people who need it.
          </p>
        </header>
        <TransferCard />
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-it-works-title"
        className="relative isolate left-1/2 mt-20 w-screen -translate-x-1/2 overflow-hidden bg-[#0073b9] text-[#ffffff] scroll-mt-24"
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden h-full w-full md:block"
          viewBox="0 0 1600 640"
          preserveAspectRatio="none"
        >
          <g fill="#002342" opacity=".3">
            <path d="M156 292c116-48 206-24 322-55 130-35 193-78 332-75 102 2 148 31 246 5l212-58-104 52c-106 54-177 46-292 57-117 12-184 57-303 64-122 7-249-14-383 28l-67 21z" />
            <path d="M247 402c116-32 192-13 302-36 104-21 166-57 280-50 92 6 150 30 242 7l197-47-114 48c-95 40-169 40-281 46-102 5-156 39-258 49-126 11-232-12-351 15l-83 20z" />
            <path d="M391 501c92-28 151-12 236-28 77-15 119-44 214-43 81 1 124 22 201 5l123-28-76 39c-71 36-143 33-225 39-79 7-125 27-204 34-91 8-169-7-254 14l-66 16z" />
            <path d="M421 226c80-24 142-18 205-35 67-18 109-39 180-34 51 3 81 17 139 5l107-24-63 30c-57 27-102 27-165 31-66 5-98 23-169 31-74 8-140-3-213 17l-52 15z" />
          </g>
        </svg>
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6 w-full"
          viewBox="0 0 1600 24"
          preserveAspectRatio="none"
        >
          <path
            fill="#ffffff"
            d="M0 0H1600V18L1597 15L1576 17L1566 11L1539 18L1522 18L1511 17L1502 12L1486 13L1464 11L1450 14L1425 17L1399 10L1379 15L1365 14L1341 17L1318 14L1303 18L1276 10L1250 12L1225 12L1208 17L1192 11L1181 13L1157 12L1134 16L1120 16L1105 12L1092 18L1079 11L1061 16L1036 16L1019 13L1002 14L988 16L973 13L964 12L951 10L934 15L924 18L909 16L895 18L875 13L865 15L846 11L827 10L817 16L795 15L778 14L758 13L745 14L724 14L709 15L695 17L681 10L655 18L636 17L613 10L598 11L576 12L555 11L533 12L523 14L506 14L491 18L475 17L448 15L434 10L414 11L392 16L366 14L345 10L333 16L317 10L294 13L276 12L261 14L247 16L235 18L225 11L212 17L186 17L160 16L150 14L140 18L127 15L102 11L82 15L71 11L51 14L27 14L14 17L0 13Z"
          />
        </svg>
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6 w-full"
          viewBox="0 0 1600 24"
          preserveAspectRatio="none"
        >
          <path
            fill="#ffffff"
            d="M0 14L10 14L36 17L59 15L70 10L94 18L114 14L132 18L151 10L178 11L198 11L208 12L226 17L248 18L275 16L295 17L317 10L337 14L348 17L358 14L380 10L394 16L411 12L431 11L447 10L468 16L495 10L504 10L516 18L534 18L554 18L569 15L589 10L612 11L636 12L663 14L679 13L700 13L724 15L742 18L751 10L763 12L777 12L793 11L807 17L816 17L827 15L842 12L868 17L877 10L904 11L915 14L928 14L938 14L958 11L980 14L1007 14L1033 18L1057 11L1081 12L1102 15L1115 14L1130 11L1145 14L1163 14L1175 14L1189 17L1205 15L1225 15L1250 11L1276 13L1293 15L1319 10L1328 18L1352 12L1365 11L1388 13L1404 13L1427 17L1452 16L1469 18L1479 10L1506 10L1523 17L1538 18L1553 17L1571 17L1595 16L1600 11V24H0Z"
          />
        </svg>
        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 py-14 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
          <header className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white">
              How it works
            </p>
            <h2
              id="how-it-works-title"
              className="mx-auto mt-3 max-w-3xl font-serif text-3xl leading-tight tracking-tight text-white sm:text-4xl"
            >
              Upload. Set access. Share.
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white">
              Every transfer has one link, with expiry and optional password protection built in.
            </p>
          </header>

          <ol
            aria-label="File transfer steps"
            className="mt-8 grid gap-5 sm:mt-10 md:grid-cols-3 md:gap-8"
          >
            {transferSteps.map((step, index) => (
              <li
                key={step.title}
                className="relative rounded-2xl border border-[#d9cdbf] bg-[#ffffff] p-5 text-[#002342] sm:p-6"
              >
                <div className="mb-5 flex items-center gap-3">
                  <span className="font-serif text-2xl leading-none tabular-nums text-[#0073b9]">
                    0{index + 1}
                  </span>
                  <span className="h-px flex-1 bg-[#d9cdbf]" />
                </div>
                <h3 className="text-base font-semibold tracking-tight sm:text-lg">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#002342]">
                  {step.description}
                </p>
                {index < transferSteps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-5 left-1/2 z-10 flex h-7 w-7 -translate-x-1/2 rotate-90 items-center justify-center rounded-full border border-[#d9cdbf] bg-[#ffffff] text-[#0073b9] md:bottom-auto md:left-auto md:right-[-2rem] md:top-1/2 md:translate-x-0 md:-translate-y-1/2 md:rotate-0"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        id="features"
        aria-labelledby="features-title"
        className="mx-auto mt-20 max-w-5xl scroll-mt-24 rounded-[1.75rem] border border-[#f7f5f0] bg-[#f7f5f0] p-6 sm:p-8 lg:p-10"
      >
        <header className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.7fr)] md:items-end md:gap-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0073b9]">
              Transfer controls
            </p>
            <h2
              id="features-title"
              className="mt-3 max-w-2xl font-serif text-2xl leading-tight tracking-tight text-[#002342] sm:text-3xl"
            >
              Limits, expiry, and protection.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#002342] md:justify-self-end">
            Match your plan to your files, then choose an expiry and password if needed.
          </p>
        </header>

        <div className="mt-7 grid divide-y divide-[#f7f5f0] border-y border-[#f7f5f0] md:grid-cols-3 md:divide-x md:divide-y-0">
          <article className="py-5 md:pr-6 md:py-6">
            <Files className="mb-4 h-5 w-5 text-[#1a5f8a]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#2d3748]">File and transfer limits</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4a5563]">
              Free: {formatBytes(PLANS.free.maxFileSizeBytes)} per file,{' '}
              {formatBytes(PLANS.free.maxTransferSizeBytes)} per transfer. Pro:{' '}
              {formatBytes(PLANS.pro.maxFileSizeBytes)} per file,{' '}
              {formatBytes(PLANS.pro.maxTransferSizeBytes)} per transfer.
            </p>
          </article>
          <article className="py-5 md:px-6 md:py-6">
            <Clock3 className="mb-4 h-5 w-5 text-[#1a5f8a]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#2d3748]">A clear expiry</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4a5563]">
              Free links last up to {PLANS.free.expiryDays} days. Pro lets you choose up to{' '}
              {PLANS.pro.expiryDays} days.
            </p>
          </article>
          <article className="py-5 md:pl-6 md:py-6">
            <LockKeyhole className="mb-4 h-5 w-5 text-[#1a5f8a]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#2d3748]">Optional password protection</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4a5563]">
              Add a password that recipients enter before opening the transfer.
            </p>
          </article>
        </div>
      </section>

      <section
        id="supported-payments"
        aria-labelledby="supported-payments-title"
        aria-describedby="supported-payments-description supported-payments-focus"
        tabIndex={0}
        className="country-marquee relative isolate left-1/2 mt-20 w-screen -translate-x-1/2 scroll-mt-24 overflow-hidden bg-[#d5d9db] py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0073b9]"
      >
        <div className="mx-auto max-w-[1800px] space-y-4">
          <header className="px-5 text-center">
            <h2
              id="supported-payments-title"
              className="text-xl font-semibold tracking-tight text-[#002342] sm:text-2xl"
            >
              Local currency payments
            </h2>
            <p
              id="supported-payments-description"
              className="mt-1 text-sm leading-relaxed text-[#002342]"
            >
              One-time Pro checkout is available in these countries.
            </p>
            <p id="supported-payments-focus" className="sr-only">
              Focus this section to pause the scrolling country lists.
            </p>
          </header>
          <CountryTrack />
          <CountryTrack reverse decorative />
        </div>
      </section>
    </div>
  );
}

function CountryTrack({
  reverse = false,
  decorative = false,
}: {
  reverse?: boolean;
  decorative?: boolean;
}) {
  const countries = reverse
    ? [...BACHS_SUPPORTED_COUNTRIES].reverse()
    : BACHS_SUPPORTED_COUNTRIES;

  return (
    <div
      aria-hidden={decorative || undefined}
      className={`country-marquee-row${decorative ? ' country-marquee-row--decorative' : ''}`}
    >
      <div className={`country-marquee-track${reverse ? ' country-marquee-track--reverse' : ''}`}>
        {[false, true].map((duplicate) => (
          <ul
            key={duplicate ? 'duplicate' : 'countries'}
            aria-label={duplicate ? undefined : 'Supported countries and currencies'}
            aria-hidden={duplicate || undefined}
            className={`country-marquee-group${duplicate ? ' country-marquee-group--duplicate' : ''}`}
          >
            {countries.map((country) => (
              <li key={country.name} className="country-marquee-pill">
                <span aria-hidden="true">{country.flag}</span>
                <span>{country.name}</span>
                <span className="country-marquee-code">{country.currencyCode}</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
