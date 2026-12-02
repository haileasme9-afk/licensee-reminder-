"use client";

import { useState } from "react";

import { RefreshIcon, SendIcon } from "@/components/icons";

interface CheckResult {
  checked: number;
  notified: number;
  failed: number;
  skipped: number;
  daysBefore: number;
  details: string[];
}

export default function RunCheck() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch("/api/admin/run-check", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        result?: CheckResult;
      };
      if (!response.ok || !data.result) {
        setError(data.error ?? "The expiry check failed.");
        return;
      }
      setResult(data.result);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="card flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
          <SendIcon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-white">Run expiry check</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Vercel Cron runs this daily at 09:00 UTC. Trigger it manually to test.
          </p>
        </div>
      </div>

      <button
        type="button"
        className="btn-secondary mt-5 w-full"
        onClick={() => void run()}
        disabled={running}
      >
        <RefreshIcon className={`h-4 w-4 ${running ? "animate-spin" : ""}`} />
        {running ? "Checking certificates…" : "Run check now"}
      </button>

      {error ? (
        <p className="mt-4 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-300">
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Checked", value: result.checked },
              { label: "Alerted", value: result.notified },
              { label: "Failed", value: result.failed },
              { label: "Skipped", value: result.skipped },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2"
              >
                <p className="text-[10px] uppercase tracking-wide text-slate-500">
                  {item.label}
                </p>
                <p className="text-base font-semibold text-white">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-white/[0.06] bg-ink-950/50 p-3">
            {result.details.length === 0 ? (
              <p className="text-xs text-slate-500">No details.</p>
            ) : (
              result.details.map((detail, index) => (
                <p key={index} className="text-[11px] leading-relaxed text-slate-400">
                  {detail}
                </p>
              ))
            )}
          </div>
          <p className="text-[11px] text-slate-600">
            Warning window: {result.daysBefore} days before expiry.
          </p>
        </div>
      ) : null}
    </div>
  );
}
