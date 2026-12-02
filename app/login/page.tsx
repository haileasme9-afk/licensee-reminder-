import { redirect } from "next/navigation";

import { Logo } from "@/components/Logo";
import { CheckIcon } from "@/components/icons";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sign in" };

const benefits = [
  "Every renewal date in one clean dashboard",
  "Telegram alerts before anything expires",
  "Admin controls for teams, roles and delivery",
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "admin" ? "/admin" : "/dashboard");
  }

  const { next } = await searchParams;

  return (
    <div className="relative min-h-screen overflow-hidden lg:grid lg:grid-cols-2">
      <div className="pointer-events-none absolute inset-0 grid-lines" />

      <div className="relative hidden flex-col justify-between border-r border-white/[0.06] bg-ink-950/40 p-10 lg:flex xl:p-14">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-600/20 blur-[100px]" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-cyan-400/10 blur-[100px]" />

        <Logo size="lg" />

        <div className="relative max-w-lg animate-fade-up">
          <span className="badge border border-brand-500/25 bg-brand-500/10 text-brand-300">
            License expiry monitoring
          </span>
          <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight text-white xl:text-[42px]">
            Never be surprised by an{" "}
            <span className="text-gradient">expired license</span> again.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            LicenseGuard keeps renewal dates, ownership and spend in one place —
            then pings your team on Telegram before the deadline hits.
          </p>

          <ul className="mt-8 space-y-3">
            {benefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-center gap-3 text-sm text-slate-300"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-300">
                  <CheckIcon className="h-3.5 w-3.5" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-600">
          © {new Date().getFullYear()} LicenseGuard · Built with Next.js &amp; Neon
        </p>
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo size="lg" />
          </div>
          <div className="animate-fade-up">
            <LoginForm next={next} />
          </div>
          <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-600">
            Sessions are secured with signed, HTTP-only cookies. Your license data
            stays in your Neon database.
          </p>
        </div>
      </div>
    </div>
  );
}
