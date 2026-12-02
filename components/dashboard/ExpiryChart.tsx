import { formatMoney, monthLabel } from "@/lib/date";
import type { License } from "@/lib/types";

export default function ExpiryChart({
  licenses,
  annualSpend,
}: {
  licenses: License[];
  annualSpend: number;
}) {
  const now = new Date();
  const buckets = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + index, 1)
    );
    return {
      key: `${date.getUTCFullYear()}-${date.getUTCMonth()}`,
      label: monthLabel(date),
      count: 0,
    };
  });

  const byKey = new Map(buckets.map((bucket, index) => [bucket.key, index]));
  let later = 0;

  for (const license of licenses) {
    if (license.status === "archived" || !license.expiresAt) continue;
    const date = new Date(`${license.expiresAt}T00:00:00Z`);
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
    const index = byKey.get(key);
    if (index !== undefined) {
      buckets[index].count += 1;
    } else if (date.getTime() >= Date.now()) {
      later += 1;
    }
  }

  const max = Math.max(1, ...buckets.map((bucket) => bucket.count));

  return (
    <div className="card h-full p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Renewals ahead</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Planned expirations over the next 6 months
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-right">
          <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
            Annual spend
          </p>
          <p className="text-sm font-semibold text-white">
            {formatMoney(annualSpend)}
          </p>
        </div>
      </div>

      <div className="mt-8 flex h-40 items-end gap-2 sm:gap-4">
        {buckets.map((bucket) => {
          const height =
            bucket.count === 0 ? 4 : Math.max(10, (bucket.count / max) * 100);
          return (
            <div
              key={bucket.label}
              className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
            >
              <div className="relative flex w-full flex-1 items-end">
                <div
                  className="relative w-full rounded-t-lg bg-gradient-to-t from-brand-600/50 to-cyan-400/80 transition duration-300 group-hover:from-brand-500 group-hover:to-cyan-300"
                  style={{ height: `${height}%` }}
                >
                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-semibold text-slate-400">
                    {bucket.count}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                {bucket.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
          Scheduled renewals
        </span>
        {later > 0 ? <span>+{later} beyond this window</span> : <span>&nbsp;</span>}
      </div>
    </div>
  );
}
