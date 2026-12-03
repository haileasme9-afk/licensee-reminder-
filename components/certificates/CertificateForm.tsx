"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Certificate, SessionUser } from "@/lib/types";
import { todayUTC } from "@/lib/date";
import { hasPageAccess } from "@/lib/page-access";

interface CertificateFormProps {
  currentUser: SessionUser;
  certificate?: Certificate | null;
  users?: { id: string; name: string; email: string }[];
  onSaved?: () => void;
  onCancel?: () => void;
}

function todayString(): string {
  return new Date(todayUTC()).toISOString().slice(0, 10);
}

export default function CertificateForm({
  currentUser,
  certificate,
  users = [],
  onSaved,
  onCancel,
}: CertificateFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    certificateName: certificate?.certificateName ?? "",
    issuer: certificate?.issuer ?? "",
    certificateType: certificate?.certificateType ?? "SSL/TLS",
    serialNumber: certificate?.serialNumber ?? "",
    startsAt: certificate?.startsAt ?? todayString(),
    expiresAt: certificate?.expiresAt ?? "",
    notes: certificate?.notes ?? "",
    userId: certificate?.userId ?? currentUser.id,
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (form.startsAt && form.expiresAt && form.startsAt > form.expiresAt) {
      setError("Start date must be on or before the expiry date.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        certificate ? `/api/certificates/${certificate.id}` : "/api/certificates",
        {
          method: certificate ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            status: certificate?.status ?? "active",
          }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Unable to save this certificate.");
        return;
      }

      if (onSaved) {
        onSaved();
      } else if (hasPageAccess(currentUser, "certificates")) {
        router.push("/certificates");
      } else {
        setNotice(
          "Certificate saved. Ask your administrator for Certificate Inventory access to review it."
        );
        setForm((previous) => ({
          ...previous,
          certificateName: "",
          issuer: "",
          serialNumber: "",
          expiresAt: "",
          notes: "",
        }));
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="label" htmlFor="certificate-name">
          Certificate name
        </label>
        <input
          id="certificate-name"
          className="input"
          value={form.certificateName}
          onChange={(event) => update("certificateName", event.target.value)}
          placeholder="e.g. SSL Certificate — example.com"
          maxLength={160}
          required
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="certificate-issuer">
            Issuer
          </label>
          <input
            id="certificate-issuer"
            className="input"
            value={form.issuer}
            onChange={(event) => update("issuer", event.target.value)}
            placeholder="e.g. Let's Encrypt"
            maxLength={120}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="certificate-type">
            Certificate type
          </label>
          <select
            id="certificate-type"
            className="input"
            value={form.certificateType}
            onChange={(event) => update("certificateType", event.target.value)}
          >
            {["SSL/TLS", "Code Signing", "S/MIME", "Client Authentication", "Root CA", "Other"].map(
              (type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="certificate-serial">
          Serial number or domain
        </label>
        <input
          id="certificate-serial"
          className="input"
          value={form.serialNumber}
          onChange={(event) => update("serialNumber", event.target.value)}
          placeholder="e.g. example.com or certificate serial"
          maxLength={120}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="certificate-start">
            Start date
          </label>
          <input
            id="certificate-start"
            className="input"
            type="date"
            value={form.startsAt}
            onChange={(event) => update("startsAt", event.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="certificate-expiry">
            Expiry date
          </label>
          <input
            id="certificate-expiry"
            className="input"
            type="date"
            value={form.expiresAt}
            onChange={(event) => update("expiresAt", event.target.value)}
            required
          />
        </div>
      </div>

      {currentUser.role === "admin" && users.length > 0 ? (
        <div>
          <label className="label" htmlFor="certificate-owner">
            Assigned to
          </label>
          <select
            id="certificate-owner"
            className="input"
            value={form.userId}
            onChange={(event) => update("userId", event.target.value)}
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.email})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <label className="label" htmlFor="certificate-notes">
          Notes
        </label>
        <textarea
          id="certificate-notes"
          className="input min-h-24 resize-y"
          value={form.notes}
          onChange={(event) => update("notes", event.target.value)}
          placeholder="Renewal contact, deployment, or other notes"
          maxLength={2000}
        />
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-3 border-t border-white/[0.06] pt-5">
        {onCancel ? (
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        ) : null}
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving
            ? "Saving…"
            : certificate
              ? "Save changes"
              : "Add certificate"}
        </button>
      </div>
    </form>
  );
}
