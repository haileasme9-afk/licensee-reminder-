import NotificationSettings from "@/components/admin/NotificationSettings";
import RunCheck from "@/components/admin/RunCheck";
import UserManager from "@/components/admin/UserManager";
import Link from "next/link";
import StatCard from "@/components/StatCard";
import {
  BellIcon,
  ClockIcon,
  KeyIcon,
  UsersIcon,
} from "@/components/icons";
import { getCertificateStatus } from "@/lib/certificates";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminRoles,
  getAdminUsers,
  getAllCertificates,
  getNotificationCounts,
  getRecentNotifications,
} from "@/lib/data";
import { formatDateTime } from "@/lib/date";
import { getTelegramConfig } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin console" };

const statusStyles: Record<string, string> = {
  sent: "border border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  failed: "border border-rose-500/25 bg-rose-500/10 text-rose-300",
  skipped: "border border-white/10 bg-white/[0.04] text-slate-400",
};

export default async function AdminPage() {
  const admin = await requireAdmin();

  const [users, roles, certificates, notifications, notificationCounts, telegram] =
    await Promise.all([
      getAdminUsers(),
      getAdminRoles(),
      getAllCertificates(),
      getRecentNotifications(20),
      getNotificationCounts(),
      getTelegramConfig(),
    ]);

  const expiring = certificates.filter(
    (certificate) => getCertificateStatus(certificate) === "expiring"
  ).length;

  const tokenFromEnv = Boolean(process.env.TELEGRAM_BOT_TOKEN);
  const hasToken = Boolean(telegram.token);
  const defaultChatId = telegram.defaultChatId;
  const daysBefore = telegram.daysBefore;

  const admins = users.filter((user) => user.role === "admin").length;
  const members = users.length;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
            Administration
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Admin console
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Manage members, Telegram delivery and certificate expiry alerts for
            the whole workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/roles" className="btn-secondary">
            Manage roles
          </Link>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-indigo-600 text-[11px] font-semibold text-white">
              {admin.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join("")}
            </span>
            <div className="text-right">
              <p className="text-xs font-medium text-white">{admin.name}</p>
              <p className="text-[10px] text-slate-500">
                {admins} admin{admins === 1 ? "" : "s"} · {members} account
                {members === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Team members"
          value={members}
          hint={`${admins} administrator${admins === 1 ? "" : "s"}`}
          icon={UsersIcon}
          tone="brand"
        />
        <StatCard
          label="Certificates"
          value={certificates.length}
          hint="Across every member"
          icon={KeyIcon}
          tone="cyan"
        />
        <StatCard
          label="Expiring in 30 days"
          value={expiring}
          hint="Will trigger alerts"
          icon={ClockIcon}
          tone="amber"
        />
        <StatCard
          label="Alerts sent"
          value={notificationCounts.sent}
          hint={
            notificationCounts.failed > 0
              ? `${notificationCounts.failed} failed deliveries`
              : "No failed deliveries"
          }
          icon={BellIcon}
          tone="emerald"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <NotificationSettings
            defaultChatId={defaultChatId}
            daysBefore={daysBefore}
            hasToken={hasToken}
            tokenFromEnv={tokenFromEnv}
          />
        </div>
        <RunCheck />
      </section>

      <UserManager users={users} roles={roles} currentUserId={admin.id} />

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Notification log</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            The latest Telegram delivery attempts across the workspace.
          </p>
        </div>

        <div className="card overflow-hidden">
          {notifications.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-white">No alerts yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Notifications appear here after the first expiry check runs.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="table-head">Time</th>
                    <th className="table-head">Recipient</th>
                    <th className="table-head">Certificate</th>
                    <th className="table-head">Channel</th>
                    <th className="table-head">Status</th>
                    <th className="table-head">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.map((notification) => (
                    <tr
                      key={notification.id}
                      className="border-b border-white/[0.04] last:border-0"
                    >
                      <td className="table-cell whitespace-nowrap text-xs text-slate-400">
                        {formatDateTime(notification.createdAt)}
                      </td>
                      <td className="table-cell text-xs text-slate-300">
                        {notification.userEmail ?? "—"}
                      </td>
                      <td className="table-cell text-xs text-slate-300">
                        {notification.certificateName ?? "Deleted certificate"}
                      </td>
                      <td className="table-cell text-xs capitalize text-slate-400">
                        {notification.channel}
                      </td>
                      <td className="table-cell">
                        <span
                          className={`badge capitalize ${
                            statusStyles[notification.status] ??
                            "border border-white/10 bg-white/[0.04] text-slate-400"
                          }`}
                        >
                          {notification.status}
                        </span>
                      </td>
                      <td className="table-cell max-w-[320px]">
                        <p className="truncate text-xs text-slate-500">
                          {notification.status === "failed"
                            ? notification.error || "Delivery failed"
                            : notification.status === "skipped"
                              ? notification.error || "No Telegram chat configured"
                              : "Message delivered to Telegram"}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
