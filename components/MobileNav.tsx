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
import type { SessionUser } from "@/lib/types";

export default function MobileNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();

  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutIcon },
    { href: "/certificates/new", label: "Add Certificate", icon: PlusIcon },
    { href: "/certificates", label: "Certificates", icon: KeyIcon },
    { href: "/reports", label: "Reports", icon: ActivityIcon },
    { href: "/settings", label: "Settings", icon: SettingsIcon },
    ...(user.role === "admin"
      ? [{ href: "/admin", label: "Admin", icon: UsersIcon }]
      : []),
  ];

  return (
    <div className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/80 backdrop-blur lg:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <Logo size="sm" />
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
          {links.map((link) => {
            const active =
              pathname === link.href ||
              (pathname !== null && pathname.startsWith(`${link.href}/`));
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
            aria-label="Sign out"
          >
            <LogoutIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
