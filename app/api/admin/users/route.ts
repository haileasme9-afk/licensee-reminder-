import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { cleanText, isEmail, isUsername } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function POST(request: Request) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const name = cleanText(body?.name, 80);
    const username = cleanText(body?.username, 32)?.toLowerCase() ?? "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const role = typeof body?.role === "string" ? body.role : "";

    if (!name || !username || !email || !password) {
      return NextResponse.json(
        { error: "Name, username, email and password are required." },
        { status: 400 }
      );
    }
    if (!role) {
      return NextResponse.json(
        { error: "Select a valid role for this user." },
        { status: 400 }
      );
    }
    const roles = (await sql`select id from app_roles where id = ${role} limit 1`) as any[];
    if (!roles[0]) {
      return NextResponse.json(
        { error: "Select a role that exists." },
        { status: 400 }
      );
    }
    if (!isUsername(username)) {
      return NextResponse.json(
        { error: "Username must be 3-32 letters, numbers, dots, underscores or hyphens." },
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

    const passwordHash = await hashPassword(password);
    const rows = (await sql`
      insert into users (
        username, name, email, password_hash, role, telegram_chat_id
      )
      values (
        ${username}, ${name}, ${email}, ${passwordHash}, ${role},
        ${cleanText(body?.telegramChatId, 64)}
      )
      returning id, username, name, email, role, telegram_chat_id, page_permissions, created_at
    `) as any[];

    return NextResponse.json({ ok: true, user: rows[0] }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json(
        { error: "That username or email is already in use." },
        { status: 409 }
      );
    }
    console.error("Create user failed", error);
    return NextResponse.json({ error: "Unable to create this user." }, { status: 500 });
  }
}
