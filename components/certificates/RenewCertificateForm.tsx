"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { CertificateWithUser } from "@/lib/types";
import { todayUTC } from "@/lib/date";

function todayString(): string {
  return new Date(todayUTC()).toISOString().slice(0, 10);
}

function nextDate(date: string): string {
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  return new Date(timestamp + 86_400_000).toISOString().slice(0, 10);
}

export default function RenewCertificateForm({
  certificate,
  onSaved,
  onCancel,
}: {
  certificate: CertificateWithUser;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [startsAt, setStartsAt] = useState(todayString);
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const minExpiry = nextDate(certificate.expiresAt);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!expiresAt || expiresAt < minExpiry) {
      setError("New expiry date must be after the current expiry date.");
      return;
    }
    if (startsAt > expiresAt) {
      setError("The new start date must be on or before the new expiry date.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        `/api/certificates/${certificate.id}/renew`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ startsAt, expiresAt }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Unable to renew this certificate.");
        return;
      }

      onSaved();
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3">
        <p className="text-sm font-medium text-white">
          {certificate.certificateName}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Current expiry: {certificate.expiresAt}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="renew-starts-at">
            New start date *
          </label>
          <input
            id="renew-starts-at"
            className="input"
            type="date"
            value={startsAt}
            max={expiresAt || undefined}
            onChange={(event) => setStartsAt(event.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="renew-expires-at">
            New expiry date *
          </label>
          <input
            id="renew-expires-at"
            className="input"
            type="date"
            value={expiresAt}
            min={minExpiry}
            onChange={(event) => setExpiresAt(event.target.value)}
            required
          />
        </div>
      </div>

      <p className="text-xs leading-relaxed text-slate-500">
        Renewing updates the certificate dates, restores its active status, and
        allows expiry reminders to start again for the new term.
      </p>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-3 border-t border-white/[0.06] pt-5">
        <button
          type="button"
          className="btn-secondary"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? "Renewing…" : "Renew certificate"}
        </button>
      </div>
    </form>
  );
}
