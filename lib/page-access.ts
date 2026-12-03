import type { PagePermission, Role } from "./types";

export const MEMBER_PAGE_ACCESS_OPTIONS: {
  key: PagePermission;
  label: string;
  href: string;
}[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard" },
  { key: "certificates", label: "Certificate Inventory", href: "/certificates" },
  { key: "add_certificate", label: "Add Certificate", href: "/certificates/new" },
  { key: "reports", label: "Reports", href: "/reports" },
];

export const DEFAULT_MEMBER_PAGE_PERMISSIONS: PagePermission[] =
  MEMBER_PAGE_ACCESS_OPTIONS.map(({ key }) => key);

const validPermissions = new Set<string>(
  MEMBER_PAGE_ACCESS_OPTIONS.map(({ key }) => key)
);

function isPagePermission(value: unknown): value is PagePermission {
  return typeof value === "string" && validPermissions.has(value);
}

export function normalizePagePermissions(value: unknown): PagePermission[] {
  let parsed = value;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];

  return MEMBER_PAGE_ACCESS_OPTIONS
    .map(({ key }) => key)
    .filter((permission) => parsed.includes(permission));
}

export function validatePagePermissions(value: unknown): PagePermission[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;

  const permissions: PagePermission[] = [];
  for (const permission of value) {
    if (!isPagePermission(permission) || permissions.includes(permission)) {
      return null;
    }
    permissions.push(permission);
  }

  return permissions;
}

export function hasPageAccess(
  user: { role: Role; pagePermissions: PagePermission[] },
  permission: PagePermission
): boolean {
  return user.role === "admin" || user.pagePermissions.includes(permission);
}

export function firstAccessiblePath(user: {
  role: Role;
  pagePermissions: PagePermission[];
}): string {
  if (user.role === "admin") return "/dashboard";
  return (
    MEMBER_PAGE_ACCESS_OPTIONS.find(({ key }) =>
      user.pagePermissions.includes(key)
    )?.href ?? "/access-denied"
  );
}
