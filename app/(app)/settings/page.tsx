import Link from "next/link";

import TelegramCard from "@/components/TelegramCard";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
          Preferences
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
          Settings
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Manage your account details and certificate expiry notifications.
        </p>
      </header>

      <section className="card p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white">Account</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="label">Name</dt>
            <dd className="text-sm text-slate-200">{user.name}</dd>
          </div>
          <div>
            <dt className="label">Username</dt>
            <dd className="text-sm text-slate-200">@{user.username}</dd>
          </div>
          <div>
            <dt className="label">Email</dt>
            <dd className="text-sm text-slate-200">{user.email}</dd>
          </div>
          <div>
            <dt className="label">Role</dt>
            <dd className="text-sm capitalize text-slate-200">{user.role}</dd>
          </div>
        </dl>
      </section>

      <TelegramCard initialChatId={user.telegramChatId} />

      {user.role === "admin" ? (
        <section className="card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-white">Workspace alerts</h2>
            <p className="mt-1 text-sm text-slate-400">
              Configure the shared warning window, bot, and notification history.
            </p>
          </div>
          <Link href="/admin" className="btn-secondary">
            Admin settings
          </Link>
        </section>
      ) : (
        <p className="text-xs text-slate-500">
          Your workspace administrator manages the shared certificate warning window.
        </p>
      )}
    </div>
  );
}
