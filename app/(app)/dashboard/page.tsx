import Link from "next/link";

import StatCard from "@/components/StatCard";
import {
  AlertIcon,
  CheckCircleIcon,
  ClockIcon,
  PlusIcon,
} from "@/components/icons";
import CertificateInsights from "@/components/dashboard/CertificateInsights";
import { getCertificateStatus } from "@/lib/certificates";
import { requirePagePermission } from "@/lib/auth";
import { getAllCertificates, getCertificatesForUser } from "@/lib/data";
import { daysUntil, expiryLabel, formatDate } from "@/lib/date";
import { hasPageAccess } from "@/lib/page-access";
import type { CertificateWithUser } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePagePermission("dashboard");

  let certificates: CertificateWithUser[];
  if (user.role === "admin") {
    certificates = await getAllCertificates();
  } else {
    const own = await getCertificatesForUser(user.id);
    certificates = own.map((certificate) => ({
      ...certificate,
      userName: user.name,
      userEmail: user.email,
    }));
  }

  const tracked = certificates.filter((certificate) => certificate.status !== "archived");
  const valid = tracked.filter((certificate) => getCertificateStatus(certificate) === "valid");
  const expiring = tracked
    .filter((certificate) => getCertificateStatus(certificate) === "expiring")
    .sort((a, b) => daysUntil(a.expiresAt) - daysUntil(b.expiresAt));
  const expired = tracked
    .filter((certificate) => getCertificateStatus(certificate) === "expired")
    .sort((a, b) => daysUntil(a.expiresAt) - daysUntil(b.expiresAt));

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
            Certificate monitoring
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Keep certificates valid and catch expirations before they interrupt service.
          </p>
        </div>
        {hasPageAccess(user, "add_certificate") ? (
          <Link href="/certificates/new" className="btn-primary">
            <PlusIcon className="h-4 w-4" />
            Add certificate
          </Link>
        ) : null}
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total certificates"
          value={tracked.length}
          hint="Active and expired certificates"
          icon={ClockIcon}
          tone="brand"
        />
        <StatCard
          label="Valid"
          value={valid.length}
          hint="More than 30 days remaining"
          icon={CheckCircleIcon}
          tone="emerald"
        />
        <StatCard
          label="Expiring soon"
          value={expiring.length}
          hint="Expires within 30 days"
          icon={ClockIcon}
          tone="amber"
        />
        <StatCard
          label="Expired"
          value={expired.length}
          hint={expired.length ? "Renewal needs attention" : "No expired certificates"}
          icon={AlertIcon}
          tone="rose"
        />
      </section>

      <CertificateInsights
        certificates={tracked}
        validCount={valid.length}
        expiringCount={expiring.length}
        expiredCount={expired.length}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <AlertSection
          title="Expired certificates"
          description="These certificates have passed their expiry date."
          certificates={expired}
          tone="rose"
        />
        <AlertSection
          title="Expiring soon"
          description="Certificates expiring in the next 30 days."
          certificates={expiring}
          tone="amber"
        />
      </div>

      {hasPageAccess(user, "certificates") ? (
        <div className="flex justify-end">
          <Link href="/certificates" className="btn-secondary">
            View certificate inventory
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function AlertSection({
  title,
  description,
  certificates,
  tone,
}: {
  title: string;
  description: string;
  certificates: CertificateWithUser[];
  tone: "rose" | "amber";
}) {
  const styles =
    tone === "rose"
      ? "border-rose-500/30 bg-rose-500/[0.06] text-rose-300"
      : "border-amber-400/30 bg-amber-400/[0.06] text-amber-300";

  return (
    <section className={`rounded-2xl border p-5 sm:p-6 ${styles}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>
        <span className="badge border border-white/10 bg-white/[0.04] text-slate-300">
          {certificates.length}
        </span>
      </div>
      {certificates.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500">No {title.toLowerCase()}.</p>
      ) : (
        <ul className="mt-4 divide-y divide-white/[0.06]">
          {certificates.slice(0, 5).map((certificate) => (
            <li
              key={certificate.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {certificate.certificateName}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {certificate.issuer} · {certificate.certificateType}
                  {certificate.userName ? ` · ${certificate.userName}` : ""}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs font-medium text-slate-300">
                  {expiryLabel(daysUntil(certificate.expiresAt))}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Expires {formatDate(certificate.expiresAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
