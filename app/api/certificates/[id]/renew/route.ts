import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { mapCertificate } from "@/lib/data";
import { toDateOnly } from "@/lib/date";
import { sql } from "@/lib/db";
import { hasPageAccess } from "@/lib/page-access";
import { isDateString } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPageAccess(user, "certificates")) {
    return NextResponse.json({ error: "Certificate inventory access is required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid certificate id." }, { status: 400 });
  }

  try {
    const body = (await request.json().catch(() => null)) as
      | { startsAt?: unknown; expiresAt?: unknown }
      | null;
    if (!body || !isDateString(body.startsAt) || !isDateString(body.expiresAt)) {
      return NextResponse.json(
        { error: "Valid new start and expiry dates are required." },
        { status: 400 }
      );
    }
    if (body.startsAt > body.expiresAt) {
      return NextResponse.json(
        { error: "The new start date must be on or before the new expiry date." },
        { status: 400 }
      );
    }

    const rows = (await sql`
      select * from certificates where id = ${id} limit 1
    `) as any[];
    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
    }
    if (user.role !== "admin" && existing.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (existing.status === "archived") {
      return NextResponse.json(
        { error: "Restore this certificate before renewing it." },
        { status: 400 }
      );
    }

    const currentExpiry = toDateOnly(existing.expires_at);
    const today = new Date().toISOString().slice(0, 10);
    if (!currentExpiry || body.expiresAt <= currentExpiry || body.expiresAt <= today) {
      return NextResponse.json(
        { error: "New expiry date must be in the future and after the current expiry." },
        { status: 400 }
      );
    }

    const updated = (await sql`
      update certificates
      set starts_at = ${body.startsAt},
          expires_at = ${body.expiresAt},
          status = 'active',
          last_notified_at = null,
          updated_at = now()
      where id = ${id}
      returning *
    `) as any[];

    return NextResponse.json({
      ok: true,
      certificate: mapCertificate(updated[0]),
    });
  } catch (error) {
    console.error("Renew certificate failed", error);
    return NextResponse.json(
      { error: "Unable to renew this certificate." },
      { status: 500 }
    );
  }
}
