import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { mapLicense } from "@/lib/data";
import { sql } from "@/lib/db";
import { hasPageAccess } from "@/lib/page-access";
import { cleanText, isDateString, toInt, toNumberOrNull } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPageAccess(user, "certificates")) {
    return NextResponse.json({ error: "Certificate inventory access is required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid license id." }, { status: 400 });
  }

  try {
    const rows = (await sql`select * from licenses where id = ${id} limit 1`) as any[];
    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: "License not found." }, { status: 404 });
    }
    if (user.role !== "admin" && existing.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const values: unknown[] = [];
    const sets: string[] = [];
    const push = (column: string, value: unknown) => {
      values.push(value);
      sets.push(`${column} = $${values.length}`);
    };

    if ("productName" in body) {
      const value = cleanText(body.productName, 120);
      if (!value) {
        return NextResponse.json({ error: "Product name cannot be empty." }, { status: 400 });
      }
      push("product_name", value);
    }
    if ("vendor" in body) push("vendor", cleanText(body.vendor, 120));
    if ("licenseKey" in body) push("license_key", cleanText(body.licenseKey, 240));
    if ("notes" in body) push("notes", cleanText(body.notes, 2000));
    if ("seats" in body) push("seats", Math.min(1_000_000, Math.max(1, toInt(body.seats, 1))));

    if ("cost" in body) {
      const cost = toNumberOrNull(body.cost);
      if (cost !== null && cost < 0) {
        return NextResponse.json({ error: "Cost cannot be negative." }, { status: 400 });
      }
      push("cost", cost);
    }

    if ("currency" in body) {
      const currency =
        typeof body.currency === "string" && /^[A-Za-z]{3}$/.test(body.currency.trim())
          ? body.currency.trim().toUpperCase()
          : "USD";
      push("currency", currency);
    }

    if ("purchasedAt" in body) {
      push("purchased_at", isDateString(body.purchasedAt) ? body.purchasedAt : null);
    }

    if ("expiresAt" in body) {
      if (!isDateString(body.expiresAt)) {
        return NextResponse.json({ error: "A valid expiry date is required." }, { status: 400 });
      }
      push("expires_at", body.expiresAt);
      push("status", body.expiresAt < new Date().toISOString().slice(0, 10) ? "expired" : "active");
    }

    if ("status" in body) {
      const status = body.status;
      if (status !== "active" && status !== "expired" && status !== "archived") {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      push("status", status);
    }

    if (user.role === "admin" && typeof body.userId === "string" && body.userId) {
      const target = (await sql`select id from users where id = ${body.userId} limit 1`) as any[];
      if (!target[0]) {
        return NextResponse.json({ error: "Assigned user was not found." }, { status: 400 });
      }
      push("user_id", body.userId);
    }

    if (sets.length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    values.push(id);
    const updated = (await sql.query(
      `update licenses set ${sets.join(", ")}, updated_at = now() where id = $${values.length} returning *`,
      values
    )) as any[];

    return NextResponse.json({ ok: true, license: mapLicense(updated[0]) });
  } catch (error) {
    console.error("Update license failed", error);
    return NextResponse.json({ error: "Unable to update this license." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPageAccess(user, "certificates")) {
    return NextResponse.json({ error: "Certificate inventory access is required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid license id." }, { status: 400 });
  }

  try {
    const rows = (await sql`select user_id from licenses where id = ${id} limit 1`) as any[];
    if (!rows[0]) {
      return NextResponse.json({ error: "License not found." }, { status: 404 });
    }
    if (user.role !== "admin" && rows[0].user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await sql`delete from licenses where id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete license failed", error);
    return NextResponse.json({ error: "Unable to delete this license." }, { status: 500 });
  }
}
