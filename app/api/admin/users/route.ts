import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { cleanText, isEmail } from "@/lib/validate";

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
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const role = body?.role === "admin" ? "admin" : "user";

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

    const passwordHash = await hashPassword(password);
    const rows = (await sql`
      insert into users (name, email, password_hash, role, telegram_chat_id)
      values (${name}, ${email}, ${passwordHash}, ${role}, ${cleanText(body?.telegramChatId, 64)})
      returning id, name, email, role, telegram_chat_id, created_at
    `) as any[];

    return NextResponse.json({ ok: true, user: rows[0] }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }
    console.error("Create user failed", error);
    return NextResponse.json({ error: "Unable to create this user." }, { status: 500 });
  }
}
