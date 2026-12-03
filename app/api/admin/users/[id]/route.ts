import { NextResponse } from "next/server";

import { getCurrentUser, hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { validatePagePermissions } from "@/lib/page-access";
import { cleanText, isUsername } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

type RouteContext = { params: Promise<{ id: string }> };

async function adminCount(): Promise<number> {
  const rows = (await sql`select count(*)::int as count from users where role = 'admin'`) as any[];
  return Number(rows[0]?.count ?? 0);
}

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const rows = (await sql`
      select id, role from users where id = ${id} limit 1
    `) as any[];
    const target = rows[0];
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const values: unknown[] = [];
    const sets: string[] = [];
    const push = (column: string, value: unknown, cast = "") => {
      values.push(value);
      sets.push(`${column} = $${values.length}${cast}`);
    };

    if ("name" in body) {
      const name = cleanText(body.name, 80);
      if (!name) {
        return NextResponse.json({ error: "Name cannot be empty." }, { status: 400 });
      }
      push("name", name);
    }

    if ("username" in body) {
      const username = cleanText(body.username, 32)?.toLowerCase() ?? "";
      if (!isUsername(username)) {
        return NextResponse.json(
          { error: "Username must be 3-32 letters, numbers, dots, underscores or hyphens." },
          { status: 400 }
        );
      }
      push("username", username);
    }

    if ("telegramChatId" in body) {
      push("telegram_chat_id", cleanText(body.telegramChatId, 64));
    }

    if ("pagePermissions" in body) {
      const pagePermissions = validatePagePermissions(body.pagePermissions);
      if (!pagePermissions) {
        return NextResponse.json(
          { error: "Select at least one valid page permission." },
          { status: 400 }
        );
      }
      push("page_permissions", JSON.stringify(pagePermissions), "::jsonb");
    }

    if ("password" in body) {
      const password = typeof body.password === "string" ? body.password : "";
      if (password.length < 8) {
        return NextResponse.json(
          { error: "Password must be at least 8 characters." },
          { status: 400 }
        );
      }
      push("password_hash", await hashPassword(password));
    }

    if ("role" in body) {
      const role = body.role;
      if (role !== "admin" && role !== "user") {
        return NextResponse.json({ error: "Invalid role." }, { status: 400 });
      }
      if (target.id === admin.id && role !== "admin") {
        return NextResponse.json(
          { error: "You cannot remove your own admin role." },
          { status: 400 }
        );
      }
      if (target.role === "admin" && role !== "admin" && (await adminCount()) <= 1) {
        return NextResponse.json(
          { error: "At least one admin account is required." },
          { status: 400 }
        );
      }
      push("role", role);
    }

    if (sets.length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    values.push(id);
    await sql.query(
      `update users set ${sets.join(", ")} where id = $${values.length}`,
      values
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json(
        { error: "That username is already in use." },
        { status: 409 }
      );
    }
    console.error("Update user failed", error);
    return NextResponse.json({ error: "Unable to update this user." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  if (id === admin.id) {
    return NextResponse.json(
      { error: "You cannot delete your own account." },
      { status: 400 }
    );
  }

  try {
    const rows = (await sql`select id, role from users where id = ${id} limit 1`) as any[];
    const target = rows[0];
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    if (target.role === "admin" && (await adminCount()) <= 1) {
      return NextResponse.json(
        { error: "At least one admin account is required." },
        { status: 400 }
      );
    }

    await sql`delete from users where id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete user failed", error);
    return NextResponse.json({ error: "Unable to delete this user." }, { status: 500 });
  }
}
