"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/Logo";
import {
  LayoutIcon,
  KeyIcon,
  LogoutIcon,
  ActivityIcon,
  PlusIcon,
  SettingsIcon,
  UsersIcon,
} from "@/components/icons";
import { signOut } from "@/lib/client";
import { hasPageAccess } from "@/lib/page-access";
import type { SessionUser } from "@/lib/types";

export default function Sidebar({ user }: { user: SessionUser }) {
  const pathname = usePathname();

  const links = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutIcon,
      permission: "dashboard" as const,
    },
    {
      href: "/certificates/new",
      label: "Add Certificate",
      icon: PlusIcon,
      permission: "add_certificate" as const,
    },
    {
      href: "/certificates",
      label: "Certificate Inventory",
      icon: KeyIcon,
      permission: "certificates" as const,
      exact: true,
    },
    {
      href: "/reports",
      label: "Reports",
      icon: ActivityIcon,
      permission: "reports" as const,
    },
    ...(user.role === "admin"
      ? [
          {
            href: "/admin",
            label: "Admin console",
            icon: UsersIcon,
            permission: null,
            exact: true,
          },
          {
            href: "/admin/roles",
            label: "Roles & access",
            icon: SettingsIcon,
            permission: null,
          },
        ]
      : []),
  ];
  const visibleLinks = links.filter((link) =>
    link.permission
      ? hasPageAccess(user, link.permission)
      : user.role === "admin"
  );

  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/[0.06] bg-ink-950/50 px-4 py-6 backdrop-blur lg:flex">
      <div className="px-2">
        <Logo />
      </div>

      <p className="mt-8 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600">
        Workspace
      </p>
      <nav className="mt-2 space-y-1">
        {visibleLinks.map((link) => {
          const active =
            pathname === link.href ||
            (!link.exact &&
              pathname !== null &&
              pathname.startsWith(`${link.href}/`));
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`nav-link ${active ? "nav-link-active" : ""}`}
            >
              <Icon className="h-[18px] w-[18px]" />
              {link.label}
              {active ? (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-400" />
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 text-xs font-semibold text-white">
              {initials || "U"}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span
              className={`badge ${
                user.role === "admin"
                  ? "border border-brand-500/25 bg-brand-500/10 text-brand-300"
                  : "border border-white/10 bg-white/[0.04] text-slate-400"
              }`}
            >
              {user.role === "admin" ? (
                <SettingsIcon className="h-3 w-3" />
              ) : (
                <KeyIcon className="h-3 w-3" />
              )}
              {user.roleName}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className="btn-ghost w-full justify-start"
        >
          <LogoutIcon className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
