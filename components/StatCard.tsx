import type { ComponentType, SVGProps } from "react";

import AnimatedNumber from "@/components/AnimatedNumber";

const tones = {
  brand: {
    ring: "border-brand-500/25 bg-brand-500/10 text-brand-300",
    glow: "from-brand-500/30",
  },
  emerald: {
    ring: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
    glow: "from-emerald-500/25",
  },
  amber: {
    ring: "border-amber-400/25 bg-amber-400/10 text-amber-300",
    glow: "from-amber-400/25",
  },
  rose: {
    ring: "border-rose-500/25 bg-rose-500/10 text-rose-300",
    glow: "from-rose-500/25",
  },
  cyan: {
    ring: "border-cyan-400/25 bg-cyan-400/10 text-cyan-300",
    glow: "from-cyan-400/25",
  },
} as const;

export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone?: keyof typeof tones;
}) {
  const style = tones[tone];

  return (
    <div className="card card-hover relative overflow-hidden p-5 motion-safe:animate-fade-up">
      <div
        className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${style.glow} to-transparent blur-2xl`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-400">{label}</p>
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${style.ring}`}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="relative mt-3 text-[28px] font-semibold leading-none tracking-tight text-white">
        {typeof value === "number" ? (
          <AnimatedNumber value={value} />
        ) : (
          value
        )}
      </p>
      {hint ? (
        <p className="relative mt-2 truncate text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
