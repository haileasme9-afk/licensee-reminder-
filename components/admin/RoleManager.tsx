"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import PageAccessCheckboxes from "@/components/admin/PageAccessCheckboxes";
import { CheckCircleIcon, PlusIcon, TrashIcon, XCircleIcon } from "@/components/icons";
import Modal from "@/components/ui/Modal";
import { DEFAULT_MEMBER_PAGE_PERMISSIONS } from "@/lib/page-access";
import type { PagePermission, RoleDefinition } from "@/lib/types";

type RoleDraft = {
  name: string;
  pagePermissions: PagePermission[];
};

type ToastState = {
  type: "success" | "error";
  message: string;
};

function createDrafts(roles: RoleDefinition[]): Record<string, RoleDraft> {
  return Object.fromEntries(
    roles.map((role) => [
      role.id,
      { name: role.name, pagePermissions: [...role.pagePermissions] },
    ])
  );
}

export default function RoleManager({
  roles: initialRoles,
}: {
  roles: RoleDefinition[];
}) {
  const router = useRouter();
  const [roles, setRoles] = useState(initialRoles);
  const [drafts, setDrafts] = useState(() => createDrafts(initialRoles));
  const [newName, setNewName] = useState("");
  const [newPermissions, setNewPermissions] = useState<PagePermission[]>([
    ...DEFAULT_MEMBER_PAGE_PERMISSIONS,
  ]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoleDefinition | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    setRoles(initialRoles);
    setDrafts(createDrafts(initialRoles));
  }, [initialRoles]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  function updateDraft(id: string, update: Partial<RoleDraft>) {
    setDrafts((previous) => ({
      ...previous,
      [id]: { ...previous[id], ...update },
    }));
  }

  async function createRole(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    try {
      const response = await fetch("/api/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), pagePermissions: newPermissions }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setToast({ type: "error", message: data.error ?? "Unable to create role." });
        return;
      }

      setNewName("");
      setNewPermissions([...DEFAULT_MEMBER_PAGE_PERMISSIONS]);
      setToast({ type: "success", message: "Role created." });
      router.refresh();
    } catch {
      setToast({ type: "error", message: "Network error — please try again." });
    } finally {
      setCreating(false);
    }
  }

  async function saveRole(id: string) {
    const draft = drafts[id];
    if (!draft) return;

    setSavingId(id);
    try {
      const response = await fetch(`/api/admin/roles/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          pagePermissions: draft.pagePermissions,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setToast({ type: "error", message: data.error ?? "Unable to update role." });
        return;
      }

      setToast({ type: "success", message: "Role updated." });
      router.refresh();
    } catch {
      setToast({ type: "error", message: "Network error — please try again." });
    } finally {
      setSavingId(null);
    }
  }

  async function deleteRole() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(
        `/api/admin/roles/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setToast({ type: "error", message: data.error ?? "Unable to delete role." });
        return;
      }

      setDeleteTarget(null);
      setToast({ type: "success", message: `${deleteTarget.name} role deleted.` });
      router.refresh();
    } catch {
      setToast({ type: "error", message: "Network error — please try again." });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <section className="card space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-white">Create a role</h2>
          <p className="mt-1 text-sm text-slate-400">
            New roles can access selected workspace pages. Admin Console access
            stays exclusive to the built-in Admin role.
          </p>
        </div>
        <form className="space-y-5" onSubmit={(event) => void createRole(event)}>
          <div className="max-w-md">
            <label className="label" htmlFor="newRoleName">
              Role name
            </label>
            <input
              id="newRoleName"
              className="input"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="e.g. Auditor"
              maxLength={40}
              required
            />
          </div>
          <PageAccessCheckboxes
            permissions={newPermissions}
            onChange={setNewPermissions}
          />
          <button type="submit" className="btn-primary" disabled={creating}>
            <PlusIcon className="h-4 w-4" />
            {creating ? "Creating…" : "Create role"}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Edit roles</h2>
          <p className="mt-1 text-sm text-slate-400">
            Role changes apply to every account assigned to that role. Assign
            accounts in the Admin Console.
          </p>
        </div>
        {roles.map((role) => {
          const draft = drafts[role.id];
          if (!draft) return null;

          return (
            <article key={role.id} className="card space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-[220px] flex-1">
                  <label className="label" htmlFor={`role-name-${role.id}`}>
                    Role name {role.isSystem ? "(built-in)" : ""}
                  </label>
                  <input
                    id={`role-name-${role.id}`}
                    className="input"
                    value={draft.name}
                    onChange={(event) =>
                      updateDraft(role.id, { name: event.target.value })
                    }
                    maxLength={40}
                  />
                </div>
                <div className="flex gap-2">
                  {!role.isSystem ? (
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => setDeleteTarget(role)}
                      disabled={savingId === role.id}
                      aria-label={`Delete ${role.name} role`}
                    >
                      <TrashIcon className="h-4 w-4" />
                      Delete
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => void saveRole(role.id)}
                    disabled={savingId !== null || deleting}
                  >
                    {savingId === role.id ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </div>

              <PageAccessCheckboxes
                permissions={draft.pagePermissions}
                onChange={(pagePermissions) =>
                  updateDraft(role.id, { pagePermissions })
                }
              />
              {role.isAdmin ? (
                <p className="rounded-xl border border-brand-400/15 bg-brand-500/[0.06] px-4 py-3 text-xs leading-5 text-brand-200/80">
                  This built-in role retains Admin Console access even if you
                  change its display name. Admin privileges cannot be granted
                  to custom roles.
                </p>
              ) : null}
            </article>
          );
        })}
      </section>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete role?"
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
              onClick={() => void deleteRole()}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete role"}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-400">
          Delete the <span className="font-medium text-white">{deleteTarget?.name}</span>{" "}
          role? Roles assigned to accounts cannot be deleted.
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
