import { NextResponse } from "next/server";

import { createSession, verifyPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { normalizePagePermissions } from "@/lib/page-access";
import type { Role } from "@/lib/types";
import { isUsername } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { username?: unknown; password?: unknown }
      | null;

    const username =
      typeof body?.username === "string"
        ? body.username.trim().toLowerCase()
        : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!isUsername(username) || !password) {
      return NextResponse.json(
        { error: "A valid username and password are required." },
        { status: 400 }
      );
    }

    const rows = (await sql`
      select
        u.id, u.username, u.email, u.name, u.role,
        roles.name as role_name,
        roles.page_permissions as role_page_permissions,
        u.password_hash, u.telegram_chat_id
      from users u
      join app_roles roles on roles.id = u.role
      where lower(u.username) = ${username}
      limit 1
    `) as any[];

    const user = rows[0];
    if (
      !user ||
      (process.env.NODE_ENV === "production" &&
        username === "admin" &&
        password === "admin") ||
      !(await verifyPassword(password, user.password_hash))
    ) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    await createSession({
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role as Role,
      roleName: user.role_name,
      pagePermissions: normalizePagePermissions(user.role_page_permissions),
      telegramChatId: user.telegram_chat_id ?? null,
    });

    return NextResponse.json({
      ok: true,
      id: user.id,
      role: user.role as Role,
    });
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
