"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import ExpiryBadge from "@/components/ExpiryBadge";
import {
  AlertIcon,
  CheckCircleIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  XCircleIcon,
} from "@/components/icons";
import Modal from "@/components/ui/Modal";
import { daysUntil, formatDate, formatMoney, todayUTC } from "@/lib/date";
import type { LicenseWithUser, SessionUser } from "@/lib/types";

type StatusFilter = "all" | "active" | "expiring" | "expired";

interface FormState {
  productName: string;
  vendor: string;
  licenseKey: string;
  seats: string;
  cost: string;
  currency: string;
  purchasedAt: string;
  expiresAt: string;
  notes: string;
  userId: string;
}

interface ToastState {
  type: "success" | "error";
  message: string;
  id: number;
}

function isoToday(offsetDays = 0): string {
  const date = new Date(todayUTC() + offsetDays * 86_400_000);
  return date.toISOString().slice(0, 10);
}

function emptyForm(userId: string): FormState {
  return {
    productName: "",
    vendor: "",
    licenseKey: "",
    seats: "1",
    cost: "",
    currency: "USD",
    purchasedAt: "",
    expiresAt: isoToday(365),
    notes: "",
    userId,
  };
}

function formFromLicense(license: LicenseWithUser): FormState {
  return {
    productName: license.productName,
    vendor: license.vendor ?? "",
    licenseKey: license.licenseKey ?? "",
    seats: String(license.seats ?? 1),
    cost: license.cost ?? "",
    currency: license.currency ?? "USD",
    purchasedAt: license.purchasedAt ?? "",
    expiresAt: license.expiresAt,
    notes: license.notes ?? "",
    userId: license.userId,
  };
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const fieldClass = "input";

export default function LicenseManager({
  licenses,
  currentUser,
  users,
  limit,
}: {
  licenses: LicenseWithUser[];
  currentUser: SessionUser;
  users: { id: string; name: string; email: string }[];
  limit?: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<"expiry" | "name" | "cost">("expiry");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LicenseWithUser | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm(currentUser.id));
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LicenseWithUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const isAdmin = currentUser.role === "admin";

  const counts = useMemo(() => {
    let active = 0;
    let expiring = 0;
    let expired = 0;
    for (const license of licenses) {
      const days = daysUntil(license.expiresAt);
      if (license.status === "expired" || days < 0) expired += 1;
      else {
        active += 1;
        if (days <= 30) expiring += 1;
      }
    }
    return { all: licenses.length, active, expiring, expired };
  }, [licenses]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = licenses.filter((license) => {
      const days = daysUntil(license.expiresAt);
      const isExpired = license.status === "expired" || days < 0;

      if (status === "active" && isExpired) return false;
      if (status === "expired" && !isExpired) return false;
      if (status === "expiring" && (isExpired || days > 30)) return false;

      if (!needle) return true;
      const haystack = [
        license.productName,
        license.vendor,
        license.licenseKey,
        license.userEmail,
        license.userName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });

    list.sort((a, b) => {
      if (sort === "name") return a.productName.localeCompare(b.productName);
      if (sort === "cost") return Number(b.cost ?? 0) - Number(a.cost ?? 0);
      return daysUntil(a.expiresAt) - daysUntil(b.expiresAt);
    });

    return list;
  }, [licenses, query, status, sort]);

  const visible = typeof limit === "number" ? filtered.slice(0, limit) : filtered;

  function openCreate() {
    setEditing(null);
    setForm(emptyForm(currentUser.id));
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(license: LicenseWithUser) {
    setEditing(license);
    setForm(formFromLicense(license));
    setFormError(null);
    setModalOpen(true);
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function submit() {
    setFormError(null);

    if (!form.productName.trim()) {
      setFormError("Give this license a product name.");
      return;
    }
    if (!form.expiresAt) {
      setFormError("Choose an expiry date.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        productName: form.productName.trim(),
        vendor: form.vendor.trim() || null,
        licenseKey: form.licenseKey.trim() || null,
        seats: Number(form.seats) || 1,
        cost: form.cost === "" ? null : Number(form.cost),
        currency: form.currency,
        purchasedAt: form.purchasedAt || null,
        expiresAt: form.expiresAt,
        notes: form.notes.trim() || null,
      };
      if (isAdmin) payload.userId = form.userId;

      const response = await fetch(
        editing ? `/api/licenses/${editing.id}` : "/api/licenses",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setFormError(data.error ?? "Unable to save this license.");
        return;
      }

      setModalOpen(false);
      setEditing(null);
      setToast({
        type: "success",
        message: editing ? "License updated." : "License added.",
        id: Date.now(),
      });
      router.refresh();
    } catch {
      setFormError("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/licenses/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setToast({
          type: "error",
          message: data.error ?? "Unable to delete this license.",
          id: Date.now(),
        });
        return;
      }
      setDeleteTarget(null);
      setToast({
        type: "success",
        message: "License deleted.",
        id: Date.now(),
      });
      router.refresh();
    } catch {
      setToast({
        type: "error",
        message: "Network error — please try again.",
        id: Date.now(),
      });
    } finally {
      setDeleting(false);
    }
  }

  const filters: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: "all", label: "All", count: counts.all },
    { key: "active", label: "Active", count: counts.active },
    { key: "expiring", label: "Expiring", count: counts.expiring },
    { key: "expired", label: "Expired", count: counts.expired },
  ];

  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-white/[0.07] px-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-5">
          <div className="relative w-full lg:max-w-xs">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search product, vendor, key…"
              className={`${fieldClass} pl-9`}
              aria-label="Search licenses"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex overflow-x-auto rounded-xl border border-white/10 bg-ink-900/60 p-1">
              {filters.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setStatus(filter.key)}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    status === filter.key
                      ? "bg-white/10 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {filter.label}
                  <span className="ml-1.5 text-[10px] text-slate-500">
                    {filter.count}
                  </span>
                </button>
              ))}
            </div>

            <select
              value={sort}
              onChange={(event) =>
                setSort(event.target.value as "expiry" | "name" | "cost")
              }
              className={`${fieldClass} w-auto py-2 text-xs`}
              aria-label="Sort licenses"
            >
              <option value="expiry">Soonest first</option>
              <option value="name">Name A–Z</option>
              <option value="cost">Highest cost</option>
            </select>

            <button type="button" onClick={openCreate} className="btn-primary py-2">
              <PlusIcon className="h-4 w-4" />
              Add license
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-brand-300">
              <AlertIcon className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">
              {licenses.length === 0 ? "No licenses tracked yet" : "No matches"}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {licenses.length === 0
                ? "Add your first license and we'll watch the expiry date for you."
                : "Try a different search term or filter."}
            </p>
            {licenses.length === 0 ? (
              <button
                type="button"
                onClick={openCreate}
                className="btn-primary mt-5"
              >
                <PlusIcon className="h-4 w-4" />
                Add your first license
              </button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="table-head">License</th>
                  {isAdmin ? <th className="table-head">Owner</th> : null}
                  <th className="table-head">Seats</th>
                  <th className="table-head">Expires</th>
                  <th className="table-head">Cost</th>
                  <th className="table-head text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((license) => (
                  <tr
                    key={license.id}
                    className="border-b border-white/[0.04] transition last:border-0 hover:bg-white/[0.02]"
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] text-[11px] font-semibold text-slate-300">
                          {initials(license.productName) || "?"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-white">
                            {license.productName}
                          </p>
                          <p className="max-w-[220px] truncate text-xs text-slate-500">
                            {license.vendor || "No vendor"}
                            {license.licenseKey ? ` · ${license.licenseKey}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    {isAdmin ? (
                      <td className="table-cell">
                        <p className="text-sm text-slate-300">{license.userName}</p>
                        <p className="text-xs text-slate-500">{license.userEmail}</p>
                      </td>
                    ) : null}
                    <td className="table-cell text-slate-400">{license.seats}</td>
                    <td className="table-cell">
                      <p className="whitespace-nowrap text-sm text-slate-300">
                        {formatDate(license.expiresAt)}
                      </p>
                      <div className="mt-1">
                        <ExpiryBadge date={license.expiresAt} />
                      </div>
                    </td>
                    <td className="table-cell whitespace-nowrap text-slate-300">
                      {formatMoney(license.cost, license.currency)}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(license)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
                          aria-label={`Edit ${license.productName}`}
                          title="Edit"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(license)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
                          aria-label={`Delete ${license.productName}`}
                          title="Delete"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {typeof limit === "number" && filtered.length > limit ? (
          <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3.5">
            <p className="text-xs text-slate-500">
              Showing {limit} of {filtered.length} licenses
            </p>
            <Link
              href="/licenses"
              className="text-xs font-semibold text-brand-300 transition hover:text-brand-200"
            >
              View all licenses →
            </Link>
          </div>
        ) : null}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit license" : "Add a license"}
        description={
          editing
            ? "Update the details or move the renewal date."
            : "Track a new subscription and get reminded before it expires."
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="license-form"
              className="btn-primary"
              disabled={submitting}
            >
              {submitting ? "Saving…" : editing ? "Save changes" : "Add license"}
            </button>
          </>
        }
      >
        <form
          id="license-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="space-y-4"
        >
          {formError ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">
              <XCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              {formError}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="productName">
                Product name *
              </label>
              <input
                id="productName"
                className="input"
                value={form.productName}
                onChange={(event) => update("productName", event.target.value)}
                placeholder="e.g. Figma Professional"
                autoFocus
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="vendor">
                Vendor
              </label>
              <input
                id="vendor"
                className="input"
                value={form.vendor}
                onChange={(event) => update("vendor", event.target.value)}
                placeholder="e.g. Figma"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="licenseKey">
              License key
            </label>
            <input
              id="licenseKey"
              className="input font-mono text-xs"
              value={form.licenseKey}
              onChange={(event) => update("licenseKey", event.target.value)}
              placeholder="XXXX-XXXX-XXXX-XXXX"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="seats">
                Seats
              </label>
              <input
                id="seats"
                type="number"
                min={1}
                className="input"
                value={form.seats}
                onChange={(event) => update("seats", event.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="cost">
                Annual cost
              </label>
              <input
                id="cost"
                type="number"
                min={0}
                step="0.01"
                className="input"
                value={form.cost}
                onChange={(event) => update("cost", event.target.value)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="label" htmlFor="currency">
                Currency
              </label>
              <select
                id="currency"
                className="input"
                value={form.currency}
                onChange={(event) => update("currency", event.target.value)}
              >
                {["USD", "EUR", "GBP", "INR", "AUD", "CAD", "JPY"].map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="purchasedAt">
                Purchased on
              </label>
              <input
                id="purchasedAt"
                type="date"
                className="input [color-scheme:dark]"
                value={form.purchasedAt}
                onChange={(event) => update("purchasedAt", event.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="expiresAt">
                Expires on *
              </label>
              <input
                id="expiresAt"
                type="date"
                className="input [color-scheme:dark]"
                value={form.expiresAt}
                onChange={(event) => update("expiresAt", event.target.value)}
                required
              />
            </div>
          </div>

          {isAdmin ? (
            <div>
              <label className="label" htmlFor="owner">
                Assigned to
              </label>
              <select
                id="owner"
                className="input"
                value={form.userId}
                onChange={(event) => update("userId", event.target.value)}
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} · {user.email}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label className="label" htmlFor="notes">
              Notes
            </label>
            <textarea
              id="notes"
              rows={3}
              className="input resize-none"
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
              placeholder="Renewal owner, PO number, billing notes…"
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete license?"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => void confirmDelete()}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete license"}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-400">
          <span className="font-medium text-white">
            {deleteTarget?.productName}
          </span>{" "}
          will be removed permanently, along with its notification history. This
          can&apos;t be undone.
        </p>
      </Modal>

      {toast ? (
        <div
          className={`fixed bottom-5 right-5 z-[60] flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl animate-fade-up ${
            toast.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/30 bg-rose-500/10 text-rose-200"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <XCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </>
  );
}
