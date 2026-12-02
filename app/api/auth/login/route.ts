import { NextResponse } from "next/server";

import { createSession, verifyPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { Role } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { email?: unknown; password?: unknown }
      | null;

    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const rows = (await sql`
      select id, email, name, role, password_hash, telegram_chat_id
      from users
      where lower(email) = ${email}
      limit 1
    `) as any[];

    const user = rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as Role,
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
