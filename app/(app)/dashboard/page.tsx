import Link from "next/link";

import AttentionList from "@/components/dashboard/AttentionList";
import ExpiryChart from "@/components/dashboard/ExpiryChart";
import LicenseManager from "@/components/licenses/LicenseManager";
import StatCard from "@/components/StatCard";
import TelegramCard from "@/components/TelegramCard";
import {
  AlertIcon,
  ClockIcon,
  KeyIcon,
  SettingsIcon,
  UsersIcon,
  ActivityIcon,
} from "@/components/icons";
import { getCurrentUser } from "@/lib/auth";
import { getAdminUsers, getAllLicenses, getLicensesForUser } from "@/lib/data";
import { daysUntil } from "@/lib/date";
import type { LicenseWithUser } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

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

  const total = licenses.length;
  const expired = licenses.filter(
    (license) => license.status === "expired" || daysUntil(license.expiresAt) < 0
  ).length;
  const active = total - expired;
  const expiring = licenses.filter((license) => {
    const days = daysUntil(license.expiresAt);
    return license.status !== "expired" && days >= 0 && days <= 30;
  }).length;
  const annualSpend = licenses
    .filter(
      (license) =>
        license.status !== "archived" && daysUntil(license.expiresAt) >= 0
    )
    .reduce((sum, license) => sum + Number(license.cost ?? 0), 0);

  const vendors = new Set(
    licenses.map((license) => license.vendor || license.productName)
  ).size;
  const health = total === 0 ? 100 : Math.round((active / total) * 100);

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date());

  const firstName = user.name.split(/\s+/)[0] ?? user.name;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
            {today}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {total === 0
              ? "Add your first license to start tracking renewals and expiry alerts."
              : `${total} license${total === 1 ? "" : "s"} tracked across ${vendors} vendor${vendors === 1 ? "" : "s"} · ${expiring} renewal${expiring === 1 ? "" : "s"} in the next 30 days.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin ? (
            <Link href="/admin" className="btn-secondary">
              <UsersIcon className="h-4 w-4" />
              Admin console
            </Link>
          ) : null}
          <Link href="/licenses" className="btn-primary">
            <KeyIcon className="h-4 w-4" />
            Manage licenses
          </Link>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total licenses"
          value={total}
          hint={`${vendors} vendor${vendors === 1 ? "" : "s"} in the portfolio`}
          icon={KeyIcon}
          tone="brand"
        />
        <StatCard
          label="Active"
          value={active}
          hint={`${health}% of the portfolio is healthy`}
          icon={ActivityIcon}
          tone="emerald"
        />
        <StatCard
          label="Expiring soon"
          value={expiring}
          hint="Within the next 30 days"
          icon={ClockIcon}
          tone="amber"
        />
        <StatCard
          label="Expired"
          value={expired}
          hint={expired > 0 ? "Needs an immediate review" : "Nothing overdue. Nice."}
          icon={AlertIcon}
          tone="rose"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ExpiryChart licenses={licenses} annualSpend={annualSpend} />
        </div>
        <div className="lg:col-span-2">
          <AttentionList licenses={licenses} isAdmin={isAdmin} />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {isAdmin ? "Workspace licenses" : "Your licenses"}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {isAdmin
                ? "Every subscription across the workspace, sorted by renewal date."
                : "Subscriptions assigned to you and when they renew."}
            </p>
          </div>
          <Link
            href="/licenses"
            className="btn-ghost text-xs"
          >
            <SettingsIcon className="h-4 w-4" />
            Full view
          </Link>
        </div>
        <LicenseManager
          licenses={licenses}
          currentUser={user}
          users={team}
          limit={6}
        />
      </section>

      <TelegramCard initialChatId={user.telegramChatId} />
    </div>
  );
}
