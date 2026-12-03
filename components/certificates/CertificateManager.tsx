"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import CertificateForm from "@/components/certificates/CertificateForm";
import RenewCertificateForm from "@/components/certificates/RenewCertificateForm";
import Modal from "@/components/ui/Modal";
import {
  AlertIcon,
  PencilIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/icons";
import { getCertificateStatus } from "@/lib/certificates";
import { daysUntil, expiryLabel, formatDate } from "@/lib/date";
import { hasPageAccess } from "@/lib/page-access";
import type {
  CertificateStatus,
  CertificateWithUser,
  SessionUser,
} from "@/lib/types";

type Filter = "all" | CertificateStatus;

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All certificates" },
  { value: "valid", label: "Valid" },
  { value: "expiring", label: "Expiring soon" },
  { value: "expired", label: "Expired" },
  { value: "archived", label: "Archived" },
];

const statusClass: Record<CertificateStatus, string> = {
  valid: "border border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  expiring: "border border-amber-400/25 bg-amber-400/10 text-amber-300",
  expired: "border border-rose-500/25 bg-rose-500/10 text-rose-300",
  archived: "border border-white/10 bg-white/[0.04] text-slate-400",
};

export default function CertificateManager({
  certificates,
  currentUser,
  users,
}: {
  certificates: CertificateWithUser[];
  currentUser: SessionUser;
  users: { id: string; name: string; email: string }[];
}) {
  const router = useRouter();
  const canAddCertificate = hasPageAccess(currentUser, "add_certificate");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<CertificateWithUser | null>(null);
  const [renewing, setRenewing] = useState<CertificateWithUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return certificates
      .filter((certificate) => {
        const status = getCertificateStatus(certificate);
        if (filter !== "all" && status !== filter) return false;
        if (!needle) return true;
        return [
          certificate.certificateName,
          certificate.issuer,
          certificate.certificateType,
          certificate.serialNumber,
          certificate.userName,
          certificate.userEmail,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => daysUntil(a.expiresAt) - daysUntil(b.expiresAt));
  }, [certificates, filter, query]);

  async function changeStatus(certificate: CertificateWithUser) {
    setBusyId(certificate.id);
    setError(null);
    const nextStatus = certificate.status === "archived" ? "active" : "archived";
    try {
      const response = await fetch(`/api/certificates/${certificate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...certificate, status: nextStatus }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to update this certificate.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(certificate: CertificateWithUser) {
    if (!window.confirm(`Permanently delete "${certificate.certificateName}"?`)) return;
    setBusyId(certificate.id);
    setError(null);
    try {
      const response = await fetch(`/api/certificates/${certificate.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to delete this certificate.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-white">All certificates</h2>
            <p className="mt-1 text-xs text-slate-500">
              Search, review expiry status, and manage certificate records.
            </p>
          </div>
          {canAddCertificate ? (
            <Link href="/certificates/new" className="btn-primary">
              <PlusIcon className="h-4 w-4" />
              Add certificate
            </Link>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 border-b border-white/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search certificates</span>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              className="input pl-9"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, issuer, type, or serial number..."
            />
          </label>
          <select
            className="input sm:w-48"
            value={filter}
            onChange={(event) => setFilter(event.target.value as Filter)}
            aria-label="Filter certificate status"
          >
            {filters.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <p role="alert" className="mx-5 mt-4 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 sm:mx-6">
            {error}
          </p>
        ) : null}

        {visible.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-slate-500">
              <AlertIcon className="h-6 w-6" />
            </span>
            <p className="mt-4 text-sm font-medium text-white">
              {certificates.length === 0
                ? "No certificates added yet"
                : "No certificates match this search"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {certificates.length === 0
                ? canAddCertificate
                  ? "Add your first certificate to start tracking its expiry."
                  : "No certificates are assigned to you yet."
                : "Try another search or status filter."}
            </p>
            {certificates.length === 0 && canAddCertificate ? (
              <Link href="/certificates/new" className="btn-primary mt-5">
                <PlusIcon className="h-4 w-4" />
                Add certificate
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                  <th className="table-head">Certificate</th>
                  <th className="table-head">Type</th>
                  <th className="table-head">Issuer</th>
                  <th className="table-head">Start date</th>
                  <th className="table-head">Expiry date</th>
                  <th className="table-head">Days left</th>
                  <th className="table-head">Status</th>
                  <th className="table-head text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((certificate) => {
                  const status = getCertificateStatus(certificate);
                  const daysLeft = daysUntil(certificate.expiresAt);
                  return (
                    <tr
                      key={certificate.id}
                      className="border-b border-white/[0.04] transition last:border-0 hover:bg-white/[0.02]"
                    >
                      <td className="table-cell min-w-56">
                        <p className="font-medium text-white">{certificate.certificateName}</p>
                        {currentUser.role === "admin" ? (
                          <p className="mt-1 text-xs text-slate-500">{certificate.userName}</p>
                        ) : certificate.serialNumber ? (
                          <p className="mt-1 font-mono text-xs text-slate-500">
                            {certificate.serialNumber}
                          </p>
                        ) : null}
                      </td>
                      <td className="table-cell text-xs">{certificate.certificateType}</td>
                      <td className="table-cell text-xs">{certificate.issuer}</td>
                      <td className="table-cell whitespace-nowrap text-xs text-slate-400">
                        {formatDate(certificate.startsAt)}
                      </td>
                      <td className="table-cell whitespace-nowrap text-xs text-slate-300">
                        {formatDate(certificate.expiresAt)}
                      </td>
                      <td className="table-cell whitespace-nowrap text-xs">
                        {status === "archived" ? "—" : expiryLabel(daysLeft)}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${statusClass[status]}`}>
                          {status === "valid" ? "Valid" : status === "expiring" ? "Expiring soon" : status[0].toUpperCase() + status.slice(1)}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center justify-end gap-1">
                          {certificate.status !== "archived" ? (
                            <button
                              type="button"
                              onClick={() => setRenewing(certificate)}
                              className="btn-ghost px-2 text-xs text-cyan-300 hover:text-cyan-200"
                              disabled={busyId === certificate.id}
                              aria-label={`Renew ${certificate.certificateName}`}
                              title="Renew certificate"
                            >
                              <RefreshIcon className="h-4 w-4" />
                              <span className="hidden xl:inline">Renew</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setEditing(certificate)}
                            className="btn-ghost px-2"
                            aria-label={`Edit ${certificate.certificateName}`}
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void changeStatus(certificate)}
                            className="btn-ghost px-2 text-xs"
                            disabled={busyId === certificate.id}
                          >
                            {certificate.status === "archived" ? "Restore" : "Archive"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(certificate)}
                            className="btn-ghost px-2 text-rose-300 hover:text-rose-200"
                            aria-label={`Delete ${certificate.certificateName}`}
                            disabled={busyId === certificate.id}
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {visible.length > 0 ? (
          <p className="border-t border-white/[0.06] px-5 py-3 text-xs text-slate-500 sm:px-6">
            Showing {visible.length} of {certificates.length} certificate
            {certificates.length === 1 ? "" : "s"}
          </p>
        ) : null}
      </section>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit certificate"
        description="Update certificate details and expiry information."
        size="lg"
      >
        {editing ? (
          <CertificateForm
            key={editing.id}
            certificate={editing}
            currentUser={currentUser}
            users={users}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        ) : null}
      </Modal>

      <Modal
        open={renewing !== null}
        onClose={() => setRenewing(null)}
        title="Renew certificate"
        description="Set the new validity period for this certificate."
        size="md"
      >
        {renewing ? (
          <RenewCertificateForm
            key={renewing.id}
            certificate={renewing}
            onSaved={() => setRenewing(null)}
            onCancel={() => setRenewing(null)}
          />
        ) : null}
      </Modal>
    </>
  );
}
