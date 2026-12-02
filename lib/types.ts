export type Role = "admin" | "user";

export type LicenseStatus = "active" | "expired" | "archived";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  telegramChatId: string | null;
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
  email: string;
  name: string;
  role: Role;
  telegramChatId: string | null;
  createdAt: string;
  licenseCount: number;
}

export interface NotificationRow {
  id: string;
  licenseId: string | null;
  productName: string | null;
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
