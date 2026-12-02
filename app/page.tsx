import Link from "next/link";

import { Logo } from "@/components/Logo";
import {
  ArrowRightIcon,
  BellIcon,
  BotIcon,
  CalendarIcon,
  CheckIcon,
  KeyIcon,
  LayoutIcon,
  LockIcon,
  RefreshIcon,
  ShieldIcon,
  SparklesIcon,
  UsersIcon,
} from "@/components/icons";

const features = [
  {
    icon: KeyIcon,
    title: "One inventory for every license",
    description:
      "Track product, vendor, seats, annual cost and renewal dates. License keys stay safe behind authenticated access.",
  },
  {
    icon: BellIcon,
    title: "Telegram alerts that actually land",
    description:
      "Daily expiry reports go straight to Telegram — with a per-user chat ID and a workspace default fallback.",
  },
  {
    icon: LayoutIcon,
    title: "A dashboard people open",
    description:
      "Active versus expired, 30-day warnings and a six-month renewal timeline. No spreadsheet archaeology required.",
  },
  {
    icon: UsersIcon,
    title: "Roles for real teams",
    description:
      "Admins manage members, assign licenses and configure delivery. Members see exactly what belongs to them.",
  },
  {
    icon: RefreshIcon,
    title: "Automated daily checks",
    description:
      "A Vercel Cron job sweeps every license at 09:00 UTC, flips expired statuses and queues the right reminders.",
  },
  {
    icon: LockIcon,
    title: "Secure by default",
    description:
      "Bcrypt password hashing, signed HTTP-only session cookies and server-side authorization on every mutation.",
  },
];

const steps = [
  {
    number: "01",
    title: "Add your licenses",
    description:
      "Enter the product, expiry date and optional cost. Takes about twenty seconds per subscription.",
  },
  {
    number: "02",
    title: "Connect Telegram",
    description:
      "Create a bot with @BotFather, paste the token and chat ID in the admin console, then send a test.",
  },
  {
    number: "03",
    title: "Forget about deadlines",
    description:
      "Every morning LicenseGuard reports what is expiring, so renewals happen before anything breaks.",
  },
];

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] grid-lines" />

      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex">
          <a href="#features" className="transition hover:text-white">
            Features
          </a>
          <a href="#how" className="transition hover:text-white">
            How it works
          </a>
          <a href="#security" className="transition hover:text-white">
            Security
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost hidden sm:inline-flex">
            Sign in
          </Link>
          <Link href="/login" className="btn-primary">
            Open dashboard
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main>
        <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-12 sm:px-8 sm:pt-20">
          <div className="grid items-center gap-16 lg:grid-cols-2">
            <div className="animate-fade-up">
              <span className="badge border border-brand-500/25 bg-brand-500/10 text-brand-300">
                <SparklesIcon className="h-3.5 w-3.5" />
                Never miss a renewal
              </span>

              <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl xl:text-6xl">
                Every license.
                <br />
                Every deadline.
                <br />
                <span className="text-gradient">Zero surprises.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
                LicenseGuard is a focused workspace for software subscriptions:
                track expiry dates, keep the team aligned and get a Telegram
                reminder before anything lapses.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/login" className="btn-primary px-5 py-3">
                  Start tracking
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <a href="#how" className="btn-secondary px-5 py-3">
                  See how it works
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                  No credit card
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                  Neon PostgreSQL
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                  Telegram alerts
                </span>
              </div>

              <p className="mt-6 text-[11px] text-slate-600">
                Demo admin:{" "}
                <span className="font-mono text-slate-400">
                  admin@licenseguard.app / Admin123!
                </span>
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-lg animate-fade-up">
              <div className="absolute -inset-6 rounded-[36px] bg-gradient-to-tr from-brand-600/25 via-transparent to-cyan-400/15 blur-2xl" />

              <div className="card relative overflow-hidden p-1.5">
                <div className="overflow-hidden rounded-[14px] border border-white/[0.06] bg-ink-950/90">
                  <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                    <span className="ml-3 flex-1 rounded-md border border-white/[0.06] bg-white/[0.03] px-3 py-1 text-[10px] text-slate-500">
                      licenseguard.app/dashboard
                    </span>
                  </div>

                  <div className="space-y-4 p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-brand-300/70">
                          Wednesday, December 2
                        </p>
                        <p className="mt-1 text-base font-semibold text-white">
                          Welcome back, Alex
                        </p>
                      </div>
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-indigo-600 text-white">
                        <ShieldIcon className="h-4 w-4" />
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: "Tracked", value: "11", tone: "text-white" },
                        { label: "Expiring", value: "4", tone: "text-amber-300" },
                        { label: "Expired", value: "1", tone: "text-rose-300" },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2"
                        >
                          <p className="text-[9px] uppercase tracking-wide text-slate-500">
                            {stat.label}
                          </p>
                          <p className={`text-lg font-semibold ${stat.tone}`}>
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="flex h-24 items-end gap-2 rounded-lg border border-white/[0.05] bg-white/[0.01] px-3 pb-3 pt-4">
                      {[35, 62, 44, 80, 56, 92].map((height, index) => (
                        <div
                          key={index}
                          className="flex-1 rounded-t bg-gradient-to-t from-brand-600/50 to-cyan-400/80"
                          style={{ height: `${height}%` }}
                        />
                      ))}
                    </div>

                    <div className="space-y-2">
                      {[
                        {
                          name: "Figma Professional",
                          meta: "Figma · 8 seats",
                          badge: "3 days left",
                          tone:
                            "border-orange-500/25 bg-orange-500/10 text-orange-300",
                        },
                        {
                          name: "Adobe Creative Cloud",
                          meta: "Adobe · 12 seats",
                          badge: "9 days left",
                          tone:
                            "border-amber-400/25 bg-amber-400/10 text-amber-300",
                        },
                        {
                          name: "Microsoft 365",
                          meta: "Microsoft · 25 seats",
                          badge: "18 days left",
                          tone:
                            "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
                        },
                      ].map((row) => (
                        <div
                          key={row.name}
                          className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-medium text-slate-200">
                              {row.name}
                            </p>
                            <p className="truncate text-[9px] text-slate-500">
                              {row.meta}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${row.tone}`}
                          >
                            {row.badge}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="absolute -right-3 top-24 hidden animate-float items-center gap-2 rounded-xl border border-cyan-400/20 bg-ink-900/95 px-3 py-2 shadow-xl sm:flex">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-cyan-400/10 text-cyan-300">
                  <BotIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold text-white">
                    Telegram alert sent
                  </p>
                  <p className="text-[9px] text-slate-500">4 licenses expiring</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
              Everything you need
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Built around the renewal date
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Not another asset tracker. Just the handful of things that stop a
              license from quietly expiring.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card card-hover p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-brand-500/20 bg-brand-500/10 text-brand-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section
          id="how"
          className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
                How it works
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Set it up once,
                <br />
                stay ahead forever.
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                Three small steps, then the boring part is automated. The daily
                cron handles status changes and reminders while you work.
              </p>
              <Link href="/login" className="btn-primary mt-7">
                Try the demo
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-3">
              {steps.map((step) => (
                <div key={step.number} className="card flex gap-4 p-5">
                  <span className="text-sm font-semibold text-brand-300/70">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="security"
          className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="card grid gap-8 p-8 sm:p-10 lg:grid-cols-3">
            {[
              {
                icon: LockIcon,
                title: "Server-side authorization",
                text: "Every API route re-checks the session and ownership before touching a row.",
              },
              {
                icon: CalendarIcon,
                title: "Daily automation",
                text: "Vercel Cron calls a secret-protected endpoint at 09:00 UTC, with manual runs available to admins.",
              },
              {
                icon: ShieldIcon,
                title: "Your data, your database",
                text: "All records live in the Neon PostgreSQL project you connect — no third-party data silo.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title}>
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="relative mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-28">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-brand-600/25 via-ink-900 to-ink-950 px-6 py-14 text-center sm:px-16 sm:py-20">
            <div className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-brand-500/30 blur-[90px]" />
            <div className="pointer-events-none absolute -right-10 bottom-0 h-64 w-64 rounded-full bg-cyan-400/15 blur-[90px]" />

            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Your next expired license is a reminder away.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300/80">
                Sign in with the demo account, add a license and watch the
                dashboard update instantly.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/login" className="btn-primary px-6 py-3">
                  Open the dashboard
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <a href="#features" className="btn-secondary px-6 py-3">
                  Browse features
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-4">
            <Logo size="sm" />
            <span className="text-xs text-slate-600">
              © {new Date().getFullYear()} LicenseGuard
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500">
            <a href="#features" className="transition hover:text-slate-300">
              Features
            </a>
            <a href="#how" className="transition hover:text-slate-300">
              How it works
            </a>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              All systems operational
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
