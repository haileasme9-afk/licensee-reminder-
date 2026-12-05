"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  CheckCircleIcon,
  PlusIcon,
  TrashIcon,
  XCircleIcon,
} from "@/components/icons";
import Modal from "@/components/ui/Modal";
import { signOut } from "@/lib/client";
import type { AdminUserRow, Role, RoleDefinition } from "@/lib/types";

type NewUserForm = {
  name: string;
  username: string;
  email: string;
  password: string;
  role: "" | Role;
  telegramChatId: string;
};

function createEmptyForm(): NewUserForm {
  return {
    name: "",
    username: "",
    email: "",
    password: "",
    role: "",
    telegramChatId: "",
  };
}

interface ToastState {
  type: "success" | "error";
  message: string;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function UserManager({
  users,
  roles,
  currentUserId,
}: {
  users: AdminUserRow[];
  roles: RoleDefinition[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<NewUserForm>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState<AdminUserRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [telegramTarget, setTelegramTarget] = useState<AdminUserRow | null>(null);
  const [telegramChatId, setTelegramChatId] = useState("");
  const [savingTelegram, setSavingTelegram] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  function openTelegram(user: AdminUserRow) {
    setTelegramTarget(user);
    setTelegramChatId(user.telegramChatId ?? "");
  }

  async function saveTelegram() {
    if (!telegramTarget) return;
    setSavingTelegram(true);
    try {
      const response = await fetch(`/api/admin/users/${telegramTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telegramChatId: telegramChatId.trim() || null }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setToast({
          type: "error",
          message: data.error ?? "Unable to update the Telegram chat ID.",
        });
        return;
      }

      const name = telegramTarget.name;
      setTelegramTarget(null);
      setToast({
        type: "success",
        message: `Telegram chat ID updated for ${name}.`,
      });
      router.refresh();
    } catch {
      setToast({ type: "error", message: "Network error — please try again." });
    } finally {
      setSavingTelegram(false);
    }
  }

  function openAdd() {
    setForm(createEmptyForm());
    setFormError(null);
    setAddOpen(true);
  }

  async function createUser() {
    setFormError(null);
    if (
      !form.name.trim() ||
      !form.username.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.role
    ) {
      setFormError("Name, username, email, password and role are required.");
      return;
    }
    if (form.password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          telegramChatId: form.telegramChatId.trim() || null,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setFormError(data.error ?? "Unable to create this user.");
        return;
      }
      setAddOpen(false);
      setToast({ type: "success", message: "User created." });
      router.refresh();
    } catch {
      setFormError("Network error — please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function changeRole(user: AdminUserRow, role: Role) {
    setBusyId(user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setToast({
          type: "error",
          message: data.error ?? "Unable to change this role.",
        });
        return;
      }

      setToast({
        type: "success",
        message: `${user.name} is now ${role === "admin" ? "an Admin" : "a Member"}.`,
      });
      router.refresh();
    } catch {
      setToast({ type: "error", message: "Network error — please try again." });
    } finally {
      setBusyId(null);
    }
  }

  function openPassword(user: AdminUserRow) {
    setPasswordTarget(user);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError(null);
  }

  async function changePassword() {
    if (!passwordTarget) return;
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const response = await fetch(`/api/admin/users/${passwordTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setPasswordError(data.error ?? "Unable to change this password.");
        return;
      }
      const isCurrentUser = passwordTarget.id === currentUserId;
      const name = passwordTarget.name;
      setPasswordTarget(null);
      setToast({ type: "success", message: `Password updated for ${name}.` });
      if (isCurrentUser) {
        await signOut();
        return;
      }
      router.refresh();
    } catch {
      setPasswordError("Network error — please try again.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/admin/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setToast({
          type: "error",
          message: data.error ?? "Unable to delete this user.",
        });
        return;
      }
      setDeleteTarget(null);
      setToast({ type: "success", message: "User deleted." });
      router.refresh();
    } catch {
      setToast({ type: "error", message: "Network error — please try again." });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-white">Team members</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Create accounts, promote admins and manage access.
            </p>
          </div>
          <button type="button" className="btn-primary py-2" onClick={openAdd}>
            <PlusIcon className="h-4 w-4" />
            Add member
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="table-head">Member</th>
                <th className="table-head">Role</th>
                <th className="table-head">Page access</th>
                <th className="table-head">Certificates</th>
                <th className="table-head">Telegram</th>
                <th className="table-head">Joined</th>
                <th className="table-head text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-white/[0.04] transition last:border-0 hover:bg-white/[0.02]"
                >
                  <td className="table-cell">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500/80 to-indigo-600/80 text-[11px] font-semibold text-white">
                        {initials(user.name) || "U"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-white">
                          {user.name}
                          {user.id === currentUserId ? (
                            <span className="ml-2 text-[10px] font-normal text-brand-300">
                              you
                            </span>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                        <p className="truncate text-xs text-slate-600">@{user.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="table-cell">
                    <select
                      value={user.role}
                      onChange={(event) =>
                        void changeRole(user, event.target.value)
                      }
                      disabled={busyId === user.id || user.id === currentUserId}
                      className={`w-auto rounded-lg border px-2 py-1 text-xs font-medium outline-none transition ${
                        user.role === "admin"
                          ? "border-brand-500/25 bg-brand-500/10 text-brand-300"
                          : "border-white/10 bg-white/[0.04] text-slate-300"
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                      aria-label={`Role for ${user.name}`}
                    >
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="table-cell">
                    <span className="text-xs text-slate-400">
                      Uses {user.roleName} access
                    </span>
                  </td>
                  <td className="table-cell text-slate-400">{user.certificateCount}</td>
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      {user.telegramChatId ? (
                        <span className="font-mono text-xs text-slate-400">
                          {user.telegramChatId}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-600">Not set</span>
                      )}
                      <button
                        type="button"
                        onClick={() => openTelegram(user)}
                        className="text-xs text-brand-300 transition hover:text-white"
                        aria-label={`Edit Telegram chat ID for ${user.name}`}
                      >
                        Edit
                      </button>
                    </div>
                  </td>
                  <td className="table-cell whitespace-nowrap text-xs text-slate-500">
                    {new Intl.DateTimeFormat("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "UTC",
                    }).format(new Date(user.createdAt))}
                  </td>
                  <td className="table-cell">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openPassword(user)}
                        className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-brand-400/30 hover:text-white"
                      >
                        Change password
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(user)}
                        disabled={user.id === currentUserId}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label={`Delete ${user.name}`}
                        title="Delete member"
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
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add team member"
        description="They can sign in immediately with these credentials."
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setAddOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-user-form"
              className="btn-primary"
              disabled={saving}
            >
              {saving ? "Creating…" : "Create member"}
            </button>
          </>
        }
      >
        <form
          id="add-user-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void createUser();
          }}
        >
          {formError ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">
              <XCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              {formError}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="newName">
                Full name *
              </label>
              <input
                id="newName"
                className="input"
                value={form.name}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, name: event.target.value }))
                }
                placeholder="Jamie Rivera"
                autoFocus
              />
            </div>
            <div>
              <label className="label" htmlFor="newEmail">
                Email *
              </label>
              <input
                id="newEmail"
                type="email"
                className="input"
                value={form.email}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, email: event.target.value }))
                }
                placeholder="jamie@company.com"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="newUsername">
                Username *
              </label>
              <input
                id="newUsername"
                className="input"
                value={form.username}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    username: event.target.value,
                  }))
                }
                placeholder="jamie.rivera"
                autoComplete="username"
              />
            </div>
            <div>
              <label className="label" htmlFor="newPassword">
                Temporary password *
              </label>
              <input
                id="newPassword"
                type="password"
                className="input font-mono text-xs"
                value={form.password}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    password: event.target.value,
                  }))
                }
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="label" htmlFor="newRole">
                Role *
              </label>
              <select
                id="newRole"
                className="input"
                value={form.role}
                required
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    role: event.target.value,
                  }))
                }
              >
                <option value="" disabled>
                  Select a role
                </option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.role ? (
            roles.find((role) => role.id === form.role)?.isAdmin ? (
              <p className="rounded-xl border border-brand-400/15 bg-brand-500/[0.06] px-4 py-3 text-xs leading-5 text-brand-200/80">
                Admin accounts can access the Admin Console. Configure
                workspace page access for each role from the Roles page.
              </p>
            ) : (
              <p className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 text-xs leading-5 text-slate-400">
                This account will inherit the page access configured for its
                selected role.
              </p>
            )
          ) : null}

          <div>
            <label className="label" htmlFor="newTelegram">
              Telegram chat ID <span className="text-slate-600">(optional)</span>
            </label>
            <input
              id="newTelegram"
              className="input"
              value={form.telegramChatId}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  telegramChatId: event.target.value,
                }))
              }
              placeholder="e.g. 123456789"
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(passwordTarget)}
        onClose={() => setPasswordTarget(null)}
        title="Change member password"
        description={
          passwordTarget
            ? `Set a new sign-in password for ${passwordTarget.name}.`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setPasswordTarget(null)}
              disabled={savingPassword}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => void changePassword()}
              disabled={savingPassword}
            >
              {savingPassword ? "Saving…" : "Update password"}
            </button>
          </>
        }
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void changePassword();
          }}
        >
          {passwordError ? (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">
              <XCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              {passwordError}
            </div>
          ) : null}
          <div>
            <label className="label" htmlFor="memberNewPassword">
              New password
            </label>
            <input
              id="memberNewPassword"
              type="password"
              className="input"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={8}
              autoComplete="new-password"
              required
              autoFocus
            />
          </div>
          <div>
            <label className="label" htmlFor="memberConfirmPassword">
              Confirm new password
            </label>
            <input
              id="memberConfirmPassword"
              type="password"
              className="input"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={8}
              autoComplete="new-password"
              required
            />
          </div>
          <p className="text-xs leading-5 text-slate-500">
            The user will need to sign in again with the new password.
          </p>
        </form>
      </Modal>

      <Modal
        open={Boolean(telegramTarget)}
        onClose={() => setTelegramTarget(null)}
        title="Manage Telegram recipient"
        description={
          telegramTarget
            ? `Set the Telegram chat ID for ${telegramTarget.name}.`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setTelegramTarget(null)}
              disabled={savingTelegram}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => void saveTelegram()}
              disabled={savingTelegram}
            >
              {savingTelegram ? "Saving…" : "Save chat ID"}
            </button>
          </>
        }
      >
        <div>
          <label className="label" htmlFor="memberTelegramChatId">
            Telegram chat ID
          </label>
          <input
            id="memberTelegramChatId"
            className="input"
            value={telegramChatId}
            onChange={(event) => setTelegramChatId(event.target.value)}
            placeholder="e.g. 123456789"
            inputMode="numeric"
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            A linked chat receives daily expiry alerts and password recovery
            codes. Leave blank to use the workspace default for expiry alerts.
          </p>
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete member?"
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
              {deleting ? "Deleting…" : "Delete member"}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-400">
          <span className="font-medium text-white">{deleteTarget?.name}</span> and
          all {deleteTarget?.certificateCount ?? 0} of their certificates will be deleted
          permanently.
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
