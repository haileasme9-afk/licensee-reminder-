import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

import { sql } from "./db";
import { SESSION_COOKIE, SESSION_MAX_AGE, getJwtSecret } from "./jwt";
import {
  firstAccessiblePath,
  hasPageAccess,
  normalizePagePermissions,
} from "./page-access";
import type { PagePermission, Role, SessionUser } from "./types";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(user: SessionUser): Promise<void> {
  const rows = (await sql`
    select session_version from users where id = ${user.id} limit 1
  `) as Array<{ session_version: number }>;
  if (!rows[0]) {
    throw new Error("Cannot create a session for a missing user.");
  }

  const token = await new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
    sessionVersion: Number(rows[0].session_version),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getJwtSecret());

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  let token: string | undefined;
  try {
    const jar = await cookies();
    token = jar.get(SESSION_COOKIE)?.value;
  } catch {
    return null;
  }

  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const id = payload.sub;
    if (!id) return null;

    const rows = (await sql`
      select
        u.id, u.username, u.email, u.name, u.role, u.telegram_chat_id,
        u.session_version, roles.name as role_name,
        roles.page_permissions as role_page_permissions
      from users u
      join app_roles roles on roles.id = u.role
      where u.id = ${id}
      limit 1
    `) as Array<{
      id: string;
      username: string;
      email: string;
      name: string;
      role: Role;
      role_name: string;
      telegram_chat_id: string | null;
      session_version: number;
      role_page_permissions: unknown;
    }>;

    const user = rows[0];
    if (!user) return null;
    const tokenSessionVersion =
      typeof payload.sessionVersion === "number" ? payload.sessionVersion : 0;
    if (tokenSessionVersion !== Number(user.session_version)) return null;
    const rolePermissions = normalizePagePermissions(user.role_page_permissions);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      roleName: user.role_name,
      pagePermissions: rolePermissions,
      telegramChatId: user.telegram_chat_id,
    };
  } catch {
    return null;
  }
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

export async function requirePagePermission(
  permission: PagePermission
): Promise<SessionUser> {
  const user = await requireUser();
  if (!hasPageAccess(user, permission)) redirect(firstAccessiblePath(user));
  return user;
}
