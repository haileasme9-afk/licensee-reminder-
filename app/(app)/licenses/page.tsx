import LicenseManager from "@/components/licenses/LicenseManager";
import { requireUser } from "@/lib/auth";
import { getAdminUsers, getAllLicenses, getLicensesForUser } from "@/lib/data";
import type { LicenseWithUser } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Licenses" };

export default async function LicensesPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";

  let licenses: LicenseWithUser[];
  let team: { id: string; name: string; email: string }[];

  if (isAdmin) {
    const [all, members] = await Promise.all([getAllLicenses(), getAdminUsers()]);
    licenses = all;
    team = members.map((member) => ({
      id: member.id,
      name: member.name,
      email: member.email,
    }));
  } else {
    const own = await getLicensesForUser(user.id);
    licenses = own.map((license) => ({
      ...license,
      userName: user.name,
      userEmail: user.email,
    }));
    team = [{ id: user.id, name: user.name, email: user.email }];
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
            License inventory
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            {isAdmin ? "All licenses" : "Your licenses"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Add subscriptions, keep renewal dates accurate and let LicenseGuard
            handle the reminders.
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-right">
          <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
            Tracked
          </p>
          <p className="text-lg font-semibold text-white">
            {licenses.length} license{licenses.length === 1 ? "" : "s"}
          </p>
        </div>
      </header>

      <LicenseManager licenses={licenses} currentUser={user} users={team} />
    </div>
  );
}
