import CertificateManager from "@/components/certificates/CertificateManager";
import { requirePagePermission } from "@/lib/auth";
import { getAdminUsers, getAllCertificates, getCertificatesForUser } from "@/lib/data";
import type { CertificateWithUser } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Certificate inventory" };

export default async function CertificatesPage() {
  const user = await requirePagePermission("certificates");
  let certificates: CertificateWithUser[];
  let users: { id: string; name: string; email: string }[] = [];

  if (user.role === "admin") {
    const [all, members] = await Promise.all([getAllCertificates(), getAdminUsers()]);
    certificates = all;
    users = members.map(({ id, name, email }) => ({ id, name, email }));
  } else {
    const own = await getCertificatesForUser(user.id);
    certificates = own.map((certificate) => ({
      ...certificate,
      userName: user.name,
      userEmail: user.email,
    }));
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
            Certificate inventory
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            All certificates
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Search, filter, and maintain certificate details, ownership, and expiry dates.
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-right">
          <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
            Tracked
          </p>
          <p className="text-lg font-semibold text-white">
            {certificates.filter((certificate) => certificate.status !== "archived").length}
          </p>
        </div>
      </header>
      <CertificateManager
        certificates={certificates}
        currentUser={user}
        users={users}
      />
    </div>
  );
}
