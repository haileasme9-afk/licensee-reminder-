import { sql } from "./db";
import { toDateOnly, toISO } from "./date";
import { normalizePagePermissions } from "./page-access";
import type {
  AdminUserRow,
  Certificate,
  CertificateWithUser,
  License,
  LicenseStatus,
  LicenseWithUser,
  NotificationRow,
  RoleDefinition,
  Role,
} from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export function mapLicense(row: Row): License {
  return {
    id: row.id,
    userId: row.user_id,
    productName: row.product_name,
    vendor: row.vendor ?? null,
    licenseKey: row.license_key ?? null,
    seats: Number(row.seats ?? 1),
    cost: row.cost === null || row.cost === undefined ? null : String(row.cost),
    currency: row.currency ?? "USD",
    purchasedAt: toDateOnly(row.purchased_at),
    expiresAt: toDateOnly(row.expires_at) ?? "",
    notes: row.notes ?? null,
    status: (row.status ?? "active") as LicenseStatus,
    lastNotifiedAt: toISO(row.last_notified_at),
    createdAt: toISO(row.created_at) ?? "",
    updatedAt: toISO(row.updated_at) ?? "",
  };
}

export function mapCertificate(row: Row): Certificate {
  return {
    id: row.id,
    userId: row.user_id,
    certificateName: row.certificate_name,
    issuer: row.issuer,
    certificateType: row.certificate_type ?? "SSL/TLS",
    serialNumber: row.serial_number ?? null,
    startsAt: toDateOnly(row.starts_at),
    expiresAt: toDateOnly(row.expires_at) ?? "",
    notes: row.notes ?? null,
    status: row.status === "archived" ? "archived" : "active",
    lastNotifiedAt: toISO(row.last_notified_at),
    createdAt: toISO(row.created_at) ?? "",
    updatedAt: toISO(row.updated_at) ?? "",
  };
}

export async function getCertificatesForUser(userId: string): Promise<Certificate[]> {
  const rows = (await sql`
    select * from certificates
    where user_id = ${userId}
    order by expires_at asc
  `) as Row[];
  return rows.map(mapCertificate);
}

export async function getAllCertificates(): Promise<CertificateWithUser[]> {
  const rows = (await sql`
    select c.*, u.name as user_name, u.email as user_email
    from certificates c
    join users u on u.id = c.user_id
    order by c.expires_at asc
  `) as Row[];
  return rows.map((row) => ({
    ...mapCertificate(row),
    userName: row.user_name ?? "Unknown",
    userEmail: row.user_email ?? "",
  }));
}

export async function getLicensesForUser(userId: string): Promise<License[]> {
  const rows = (await sql`
    select * from licenses
    where user_id = ${userId}
    order by expires_at asc
  `) as Row[];
  return rows.map(mapLicense);
}

export async function getAllLicenses(): Promise<LicenseWithUser[]> {
  const rows = (await sql`
    select l.*, u.name as user_name, u.email as user_email
    from licenses l
    join users u on u.id = l.user_id
    order by l.expires_at asc
  `) as Row[];
  return rows.map((row) => ({
    ...mapLicense(row),
    userName: row.user_name ?? "Unknown",
    userEmail: row.user_email ?? "",
  }));
}

export async function getLicenseById(id: string): Promise<License | null> {
  const rows = (await sql`select * from licenses where id = ${id} limit 1`) as Row[];
  return rows[0] ? mapLicense(rows[0]) : null;
}

export async function getCertificateById(id: string): Promise<Certificate | null> {
  const rows = (await sql`select * from certificates where id = ${id} limit 1`) as Row[];
  return rows[0] ? mapCertificate(rows[0]) : null;
}

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  const rows = (await sql`
    select
      u.id, u.username, u.email, u.name, u.role,
      roles.name as role_name,
      u.telegram_chat_id, u.created_at,
      count(c.id)::int as certificate_count
    from users u
    join app_roles roles on roles.id = u.role
    left join certificates c on c.user_id = u.id
    group by u.id, roles.name
    order by u.created_at asc
  `) as Row[];

  return rows.map((row) => ({
    id: row.id,
    username: row.username,
    email: row.email,
    name: row.name,
    role: row.role as Role,
    roleName: row.role_name ?? row.role,
    telegramChatId: row.telegram_chat_id ?? null,
    createdAt: toISO(row.created_at) ?? "",
    certificateCount: Number(row.certificate_count ?? 0),
  }));
}

export async function getAdminRoles(): Promise<RoleDefinition[]> {
  const rows = (await sql`
    select id, name, page_permissions, is_admin, is_system
    from app_roles
    order by is_admin desc, name asc
  `) as Array<{
    id: string;
    name: string;
    page_permissions: unknown;
    is_admin: boolean;
    is_system: boolean;
  }>;

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    pagePermissions: normalizePagePermissions(row.page_permissions),
    isAdmin: row.is_admin,
    isSystem: row.is_system,
  }));
}

export async function getRecentNotifications(limit = 25): Promise<NotificationRow[]> {
  const rows = (await sql`
    select
      n.*,
      coalesce(c.certificate_name, l.product_name) as certificate_name,
      u.email as user_email
    from notifications n
    left join certificates c on c.id = n.certificate_id
    left join licenses l on l.id = n.license_id
    left join users u on u.id = coalesce(c.user_id, l.user_id)
    order by n.created_at desc
    limit ${limit}
  `) as Row[];

  return rows.map((row) => ({
    id: row.id,
    certificateId: row.certificate_id ?? null,
    certificateName: row.certificate_name ?? null,
    userEmail: row.user_email ?? null,
    channel: row.channel ?? "telegram",
    status: row.status ?? "sent",
    message: row.message ?? null,
    error: row.error ?? null,
    createdAt: toISO(row.created_at) ?? "",
  }));
}

export async function getNotificationCounts(): Promise<{
  sent: number;
  failed: number;
  total: number;
}> {
  const rows = (await sql`
    select
      count(*) filter (where status = 'sent')::int as sent,
      count(*) filter (where status = 'failed')::int as failed,
      count(*)::int as total
    from notifications
  `) as Row[];

  return {
    sent: Number(rows[0]?.sent ?? 0),
    failed: Number(rows[0]?.failed ?? 0),
    total: Number(rows[0]?.total ?? 0),
  };
}

export async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = (await sql`select key, value from app_settings`) as Row[];
  const map: Record<string, string> = {};
  for (const row of rows) map[row.key] = row.value;
  return map;
}
