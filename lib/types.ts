export type Role = string;
export type PagePermission =
  | "dashboard"
  | "certificates"
  | "add_certificate"
  | "reports";

export type LicenseStatus = "active" | "expired" | "archived";
export type CertificateStatus = "valid" | "expiring" | "expired" | "archived";

export interface SessionUser {
  id: string;
  username: string;
  email: string;
  name: string;
  role: Role;
  roleName: string;
  pagePermissions: PagePermission[];
  telegramChatId: string | null;
}

export interface RoleDefinition {
  id: Role;
  name: string;
  pagePermissions: PagePermission[];
  isAdmin: boolean;
  isSystem: boolean;
}

export interface License {
  id: string;
  userId: string;
  productName: string;
  vendor: string | null;
  licenseKey: string | null;
  seats: number;
  cost: string | null;
  currency: string;
  purchasedAt: string | null;
  expiresAt: string;
  notes: string | null;
  status: LicenseStatus;
  lastNotifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LicenseWithUser extends License {
  userName: string;
  userEmail: string;
}

export interface AdminUserRow {
  id: string;
  username: string;
  email: string;
  name: string;
  role: Role;
  roleName: string;
  telegramChatId: string | null;
  createdAt: string;
  certificateCount: number;
}

export interface NotificationRow {
  id: string;
  certificateId: string | null;
  certificateName: string | null;
  userEmail: string | null;
  channel: string;
  status: string;
  message: string | null;
  error: string | null;
  createdAt: string;
}

export interface LicenseInput {
  productName: string;
  vendor?: string | null;
  licenseKey?: string | null;
  seats?: number;
  cost?: number | null;
  currency?: string;
  purchasedAt?: string | null;
  expiresAt: string;
  notes?: string | null;
  userId?: string;
}

export interface Certificate {
  id: string;
  userId: string;
  certificateName: string;
  issuer: string;
  certificateType: string;
  serialNumber: string | null;
  startsAt: string | null;
  expiresAt: string;
  notes: string | null;
  status: "active" | "archived";
  lastNotifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateWithUser extends Certificate {
  userName: string;
  userEmail: string;
}
