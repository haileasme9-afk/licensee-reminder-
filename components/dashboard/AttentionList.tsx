import Link from "next/link";

import ExpiryBadge from "@/components/ExpiryBadge";
import { CheckCircleIcon, ChevronRightIcon } from "@/components/icons";
import { daysUntil, expiryTone } from "@/lib/date";
import type { LicenseWithUser } from "@/lib/types";

const barTones: Record<string, string> = {
  expired: "from-rose-500 to-rose-400",
  critical: "from-orange-500 to-orange-400",
  warning: "from-amber-400 to-yellow-300",
  safe: "from-emerald-500 to-emerald-400",
};

export default function AttentionList({
  licenses,
  isAdmin,
}: {
  licenses: LicenseWithUser[];
  isAdmin: boolean;
}) {
  const attention = licenses
    .filter(
      (license) =>
        license.status !== "archived" && daysUntil(license.expiresAt) <= 30
    )
    .sort((a, b) => daysUntil(a.expiresAt) - daysUntil(b.expiresAt))
    .slice(0, 5);

  return (
    <div className="card flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Needs attention</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Expiring within 30 days or already overdue
          </p>
        </div>
        <Link
          href="/licenses"
          className="inline-flex items-center gap-0.5 text-xs font-medium text-brand-300 transition hover:text-brand-200"
        >
          View all
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </Link>
      </div>

      {attention.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
            <CheckCircleIcon className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm font-medium text-white">All clear</p>
          <p className="mt-1 max-w-[220px] text-xs text-slate-500">
            Nothing expires in the next 30 days. Enjoy the calm.
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {attention.map((license) => {
            const days = daysUntil(license.expiresAt);
            const tone = expiryTone(days);
            const width =
              days < 0 ? 100 : Math.min(100, Math.max(6, 100 - (days / 30) * 100));
            return (
              <li key={license.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {license.productName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {license.vendor || "No vendor"}
                      {isAdmin ? ` · ${license.userName}` : ""}
                    </p>
                  </div>
                  <ExpiryBadge date={license.expiresAt} />
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${barTones[tone]}`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
