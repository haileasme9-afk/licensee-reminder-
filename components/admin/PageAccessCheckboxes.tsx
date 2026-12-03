"use client";

import type { PagePermission } from "@/lib/types";
import { MEMBER_PAGE_ACCESS_OPTIONS } from "@/lib/page-access";

export default function PageAccessCheckboxes({
  permissions,
  onChange,
}: {
  permissions: PagePermission[];
  onChange: (permissions: PagePermission[]) => void;
}) {
  function toggle(permission: PagePermission, checked: boolean) {
    if (checked) {
      if (!permissions.includes(permission)) onChange([...permissions, permission]);
      return;
    }

    if (permissions.length > 1) {
      onChange(permissions.filter((current) => current !== permission));
    }
  }

  return (
    <fieldset className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
      <legend className="px-1 text-sm font-semibold text-white">Page access</legend>
      <p className="mb-4 text-xs leading-5 text-slate-500">
        Choose which workspace pages this member can open. Keep at least one
        page enabled.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {MEMBER_PAGE_ACCESS_OPTIONS.map(({ key, label }) => {
          const checked = permissions.includes(key);
          return (
            <label
              key={key}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${
                checked
                  ? "border-brand-400/25 bg-brand-500/[0.08] text-slate-100"
                  : "border-white/[0.06] bg-black/10 text-slate-400 hover:border-white/15"
              }`}
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-violet-500"
                checked={checked}
                disabled={checked && permissions.length === 1}
                onChange={(event) => toggle(key, event.target.checked)}
              />
              {label}
            </label>
          );
        })}
      </div>
      <p className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.05] px-3 py-2 text-xs text-amber-200/80">
        Admin Console is reserved for Admin-role accounts.
      </p>
    </fieldset>
  );
}
