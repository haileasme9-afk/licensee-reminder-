import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { validatePagePermissions } from "@/lib/page-access";
import { cleanText } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as
    | { name?: unknown; pagePermissions?: unknown }
    | null;
  const name = cleanText(body?.name, 40);
  const pagePermissions = validatePagePermissions(body?.pagePermissions);
  if (!name || !pagePermissions) {
    return NextResponse.json(
      { error: "A role name and at least one valid page permission are required." },
      { status: 400 }
    );
  }

  try {
    const rows = (await sql`
      update app_roles
      set name = ${name},
          page_permissions = ${JSON.stringify(pagePermissions)}::jsonb,
          updated_at = now()
      where id = ${id}
      returning id
    `) as any[];
    if (rows.length === 0) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json(
        { error: "A role with that name already exists." },
        { status: 409 }
      );
    }
    console.error("Update role failed", error);
    return NextResponse.json({ error: "Unable to update this role." }, { status: 500 });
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

  try {
    const rows = (await sql`
      select is_system from app_roles where id = ${id} limit 1
    `) as Array<{ is_system: boolean }>;
    if (!rows[0]) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }
    if (rows[0].is_system) {
      return NextResponse.json(
        { error: "Built-in roles cannot be deleted." },
        { status: 400 }
      );
    }

    const assigned = (await sql`
      select count(*)::int as count from users where role = ${id}
    `) as Array<{ count: number }>;
    if (Number(assigned[0]?.count ?? 0) > 0) {
      return NextResponse.json(
        { error: "Reassign all users from this role before deleting it." },
        { status: 409 }
      );
    }

    await sql`delete from app_roles where id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: string }).code === "23503") {
      return NextResponse.json(
        { error: "Reassign all users from this role before deleting it." },
        { status: 409 }
      );
    }
    console.error("Delete role failed", error);
    return NextResponse.json({ error: "Unable to delete this role." }, { status: 500 });
  }
}
