import Link from "next/link";

import CertificateForm from "@/components/certificates/CertificateForm";
import { requireUser } from "@/lib/auth";
import { getAdminUsers } from "@/lib/data";

export const metadata = { title: "Add certificate" };

export default async function NewCertificatePage() {
  const user = await requireUser();
  const users =
    user.role === "admin"
      ? (await getAdminUsers()).map(({ id, name, email }) => ({ id, name, email }))
      : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <Link href="/certificates" className="text-xs text-slate-500 transition hover:text-slate-300">
          ← Certificate inventory
        </Link>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
          Certificate details
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
          Add certificate
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Save issuer, validity dates, and renewal notes in one place.
        </p>
      </header>
      <section className="card p-5 sm:p-7">
        <CertificateForm currentUser={user} users={users} />
      </section>
    </div>
  );
}
