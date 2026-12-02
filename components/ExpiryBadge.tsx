import { daysUntil, expiryLabel, expiryTone } from "@/lib/date";

const styles: Record<string, string> = {
  expired: "border-rose-500/25 bg-rose-500/10 text-rose-300",
  critical: "border-orange-500/25 bg-orange-500/10 text-orange-300",
  warning: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  safe: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
};

const dots: Record<string, string> = {
  expired: "bg-rose-400",
  critical: "bg-orange-400",
  warning: "bg-amber-400",
  safe: "bg-emerald-400",
};

export default function ExpiryBadge({
  date,
  showLabel = true,
}: {
  date: string;
  showLabel?: boolean;
}) {
  const days = daysUntil(date);
  const tone = expiryTone(days);

  return (
    <span
      className={`badge border ${styles[tone]}`}
      title={`${expiryLabel(days)}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[tone]}`} />
      {showLabel ? expiryLabel(days) : `${days}d`}
    </span>
  );
}
