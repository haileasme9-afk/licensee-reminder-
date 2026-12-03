import { monthLabel, todayUTC } from "@/lib/date";
import type { CertificateWithUser } from "@/lib/types";

const colors = {
  valid: "#34d399",
  expiring: "#fbbf24",
  expired: "#fb7185",
};

export default function CertificateInsights({
  certificates,
  validCount,
  expiringCount,
  expiredCount,
}: {
  certificates: CertificateWithUser[];
  validCount: number;
  expiringCount: number;
  expiredCount: number;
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
  const bucketByKey = new Map(
    buckets.map((bucket, index) => [bucket.key, index])
  );
  const today = todayUTC();
  let laterCount = 0;

  for (const certificate of certificates) {
    const expiry = Date.parse(`${certificate.expiresAt}T00:00:00Z`);
    if (!Number.isFinite(expiry) || expiry < today) continue;

    const date = new Date(expiry);
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
    const index = bucketByKey.get(key);
    if (index === undefined) {
      laterCount += 1;
    } else {
      buckets[index].count += 1;
    }
  }

  const maxCount = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const statuses = [
    { label: "Valid", count: validCount, color: colors.valid },
    { label: "Expiring soon", count: expiringCount, color: colors.expiring },
    { label: "Expired", count: expiredCount, color: colors.expired },
  ];
  const total = statuses.reduce((sum, status) => sum + status.count, 0);
  const circumference = 2 * Math.PI * 37;
  let offset = 0;
  const segments = statuses.map((status) => {
    const length = total === 0 ? 0 : (status.count / total) * circumference;
    const segment = { ...status, length, offset };
    offset += length;
    return segment;
  });

  return (
    <section className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
      <div className="card p-5 sm:p-6 motion-safe:animate-fade-up">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Expiration forecast
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Active certificates expiring in the next six months
            </p>
          </div>
          <span className="badge border border-cyan-400/20 bg-cyan-400/[0.08] text-cyan-300">
            Next 6 months
          </span>
        </div>

        <div
          className="mt-7 flex h-44 items-end gap-2 sm:gap-4"
          role="img"
          aria-label={`Certificate expirations by month: ${buckets
            .map((bucket) => `${bucket.label}, ${bucket.count}`)
            .join("; ")}`}
        >
          {buckets.map((bucket, index) => {
            const height =
              bucket.count === 0
                ? 3
                : Math.max(10, (bucket.count / maxCount) * 100);
            return (
              <div
                key={bucket.key}
                className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                title={`${bucket.count} expiration${bucket.count === 1 ? "" : "s"} in ${bucket.label}`}
              >
                <div className="relative flex w-full flex-1 items-end">
                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-semibold text-slate-400">
                    {bucket.count}
                  </span>
                  <div
                    className="origin-bottom w-full rounded-t-lg bg-gradient-to-t from-brand-600/60 to-cyan-300 transition-[height,filter] duration-300 group-hover:brightness-125 motion-safe:animate-bar-rise"
                    style={{
                      height: `${height}%`,
                      animationDelay: `${index * 80}ms`,
                    }}
                  />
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
            Scheduled expirations
          </span>
          <span>
            {laterCount > 0
              ? `+${laterCount} beyond this window`
              : "Dates shown in UTC"}
          </span>
        </div>
      </div>

      <div className="card p-5 sm:p-6 motion-safe:animate-fade-up">
        <div>
          <h2 className="text-base font-semibold text-white">
            Certificate health
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Current status across your inventory
          </p>
        </div>

        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <svg
              viewBox="0 0 100 100"
              className="h-full w-full -rotate-90 motion-safe:animate-fade-in"
              role="img"
              aria-label={`Certificate status: ${validCount} valid, ${expiringCount} expiring soon, ${expiredCount} expired`}
            >
              <circle
                cx="50"
                cy="50"
                r="37"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="10"
              />
              {segments.map((segment) => (
                <circle
                  key={segment.label}
                  cx="50"
                  cy="50"
                  r="37"
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="10"
                  strokeDasharray={`${segment.length} ${circumference}`}
                  strokeDashoffset={-segment.offset}
                  strokeLinecap="butt"
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-semibold leading-none text-white">
                {total}
              </span>
              <span className="mt-1 text-[10px] uppercase tracking-[0.12em] text-slate-500">
                tracked
              </span>
            </div>
          </div>

          <ul className="w-full space-y-3">
            {segments.map((status) => {
              const percentage =
                total === 0 ? 0 : Math.round((status.count / total) * 100);
              return (
                <li
                  key={status.label}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: status.color }}
                    />
                    {status.label}
                  </span>
                  <span className="shrink-0 text-xs font-medium text-white">
                    {status.count}
                    <span className="ml-1.5 text-slate-500">{percentage}%</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
