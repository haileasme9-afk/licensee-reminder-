import { NextResponse } from "next/server";

import { createSession, hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { Role } from "@/lib/types";
import { isEmail } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { name?: unknown; email?: unknown; password?: unknown }
      | null;

    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 80) : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email and password are required." },
        { status: 400 }
      );
    }
    if (!isEmail(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const existing = (await sql`
      select id from users where lower(email) = ${email} limit 1
    `) as any[];
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const rows = (await sql`
      insert into users (email, name, password_hash, role)
      values (${email}, ${name}, ${passwordHash}, 'user')
      returning id, email, name, role, telegram_chat_id
    `) as any[];

    const user = rows[0];
    await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as Role,
      telegramChatId: user.telegram_chat_id ?? null,
    });

    return NextResponse.json({ ok: true, id: user.id, role: "user" });
  } catch (error) {
    console.error("Registration failed", error);
    return NextResponse.json(
      { error: "Unable to create the account right now." },
      { status: 500 }
    );
  }
}
