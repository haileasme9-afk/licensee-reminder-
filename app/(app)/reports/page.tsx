import Link from "next/link";

import CertificateReport from "@/components/certificates/CertificateReport";
import StatCard from "@/components/StatCard";
import { AlertIcon, CheckCircleIcon, ClockIcon } from "@/components/icons";
import { getCertificateStatus } from "@/lib/certificates";
import { requirePagePermission } from "@/lib/auth";
import { getAllCertificates, getCertificatesForUser } from "@/lib/data";
import { hasPageAccess } from "@/lib/page-access";
import type { CertificateWithUser } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Certificate reports" };

export default async function ReportsPage() {
  const user = await requirePagePermission("reports");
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
  const counts = {
    valid: tracked.filter((certificate) => getCertificateStatus(certificate) === "valid").length,
    expiring: tracked.filter((certificate) => getCertificateStatus(certificate) === "expiring").length,
    expired: tracked.filter((certificate) => getCertificateStatus(certificate) === "expired").length,
  };

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
            Portfolio insights
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Reports
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Review expiry risk, certificate mix, and export an inventory snapshot.
          </p>
        </div>
        {hasPageAccess(user, "certificates") ? (
          <Link href="/certificates" className="btn-secondary">
            Certificate inventory
          </Link>
        ) : null}
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Valid" value={counts.valid} icon={CheckCircleIcon} tone="emerald" />
        <StatCard label="Expiring in 30 days" value={counts.expiring} icon={ClockIcon} tone="amber" />
        <StatCard label="Expired" value={counts.expired} icon={AlertIcon} tone="rose" />
      </section>

      <CertificateReport certificates={certificates} />
    </div>
  );
}
