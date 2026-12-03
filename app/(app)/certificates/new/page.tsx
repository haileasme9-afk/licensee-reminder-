import Link from "next/link";

import CertificateForm from "@/components/certificates/CertificateForm";
import { ShieldIcon } from "@/components/icons";
import { requirePagePermission } from "@/lib/auth";
import { getAdminUsers } from "@/lib/data";
import { hasPageAccess } from "@/lib/page-access";

export const metadata = { title: "Add certificate" };

export default async function NewCertificatePage() {
  const user = await requirePagePermission("add_certificate");
  const users =
    user.role === "admin"
      ? (await getAdminUsers()).map(({ id, name, email }) => ({ id, name, email }))
      : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-brand-500/[0.13] via-ink-900/80 to-cyan-500/[0.08] p-6 shadow-card sm:p-8 motion-safe:animate-fade-up">
        <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            {hasPageAccess(user, "certificates") ? (
              <Link
                href="/certificates"
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-white"
              >
                <span aria-hidden="true">←</span>
                Certificate inventory
              </Link>
            ) : null}
            <div className="mt-5 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-brand-300/20 bg-brand-400/10 text-brand-200 shadow-glow">
                <ShieldIcon className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-200/80">
                Certificate workspace
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Add a certificate
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300/80">
              Keep certificate ownership and renewal dates organized, with expiry
              visibility for your team.
            </p>
          </div>
          <div className="relative hidden min-w-48 rounded-2xl border border-white/10 bg-black/10 px-4 py-3 sm:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Status
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]" />
              Ready to track
            </p>
          </div>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.75fr)]">
        <section className="card p-5 sm:p-7 motion-safe:animate-fade-up">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-300/80">
                New record
              </p>
              <h2 className="mt-1 text-lg font-semibold text-white">
                Certificate details
              </h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Enter the certificate information and set its validity period.
              </p>
            </div>
            <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-slate-400">
              Required fields marked *
            </span>
          </div>
          <div className="pt-5">
            <CertificateForm currentUser={user} users={users} />
          </div>
        </section>

        <aside className="space-y-4 motion-safe:animate-fade-up">
          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg border border-brand-300/20 bg-brand-400/10 text-[11px] font-semibold text-brand-200">
                01
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Quick guide
              </p>
            </div>
            <h2 className="mt-4 text-base font-semibold text-white">
              Make renewals predictable
            </h2>
            <ol className="mt-4 space-y-4">
              {[
                ["Identify it", "Use a clear name and issuer."],
                ["Set the dates", "Add the validity start and expiry."],
                ["Assign ownership", "Make renewal responsibility clear."],
              ].map(([title, description], index) => (
                <li key={title} className="flex gap-3">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/[0.05] text-[10px] font-semibold text-slate-400">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-200">{title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-500">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="relative overflow-hidden rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-cyan-400/[0.08] to-brand-500/[0.08] p-5 sm:p-6">
            <div className="pointer-events-none absolute -bottom-12 -right-10 h-32 w-32 rounded-full bg-cyan-300/10 blur-2xl" />
            <div className="relative">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200/80">
                Expiry visibility
              </p>
              <h2 className="mt-2 text-base font-semibold text-white">
                Stay ahead of expiration
              </h2>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                Saved certificates appear in your inventory and dashboard so
                upcoming renewals are easier to spot.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
