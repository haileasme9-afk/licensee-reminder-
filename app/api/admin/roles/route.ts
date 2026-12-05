import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { validatePagePermissions } from "@/lib/page-access";
import { cleanText } from "@/lib/validate";

export async function POST(request: Request) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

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
    const id = `custom-${randomUUID()}`;
    const rows = (await sql`
      insert into app_roles (id, name, page_permissions)
      values (${id}, ${name}, ${JSON.stringify(pagePermissions)}::jsonb)
      returning id, name, page_permissions, is_admin, is_system
    `) as Array<{
      id: string;
      name: string;
      page_permissions: unknown;
      is_admin: boolean;
      is_system: boolean;
    }>;
    const role = rows[0];

    return NextResponse.json(
      {
        ok: true,
        role: {
          id: role.id,
          name: role.name,
          pagePermissions: role.page_permissions,
          isAdmin: role.is_admin,
          isSystem: role.is_system,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json(
        { error: "A role with that name already exists." },
        { status: 409 }
      );
    }
    console.error("Create role failed", error);
    return NextResponse.json({ error: "Unable to create this role." }, { status: 500 });
  }
}
