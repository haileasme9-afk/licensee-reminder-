import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { mapCertificate } from "@/lib/data";
import { sql } from "@/lib/db";
import { hasPageAccess } from "@/lib/page-access";
import { cleanText, isDateString } from "@/lib/validate";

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
    return NextResponse.json({ error: "Invalid certificate id." }, { status: 400 });
  }

  try {
    const rows = (await sql`select * from certificates where id = ${id} limit 1`) as any[];
    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
    }
    if (user.role !== "admin" && existing.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as
      | Record<string, unknown>
      | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const certificateName = cleanText(body.certificateName, 160);
    const issuer = cleanText(body.issuer, 120);
    const certificateType = cleanText(body.certificateType, 64);
    if (!certificateName || !issuer || !certificateType) {
      return NextResponse.json(
        { error: "Certificate name, issuer and type are required." },
        { status: 400 }
      );
    }
    if (!isDateString(body.expiresAt)) {
      return NextResponse.json(
        { error: "A valid expiry date is required." },
        { status: 400 }
      );
    }
    const startsAt = body.startsAt === "" || body.startsAt == null
      ? null
      : isDateString(body.startsAt)
        ? body.startsAt
        : undefined;
    if (startsAt === undefined) {
      return NextResponse.json({ error: "Start date is invalid." }, { status: 400 });
    }
    if (startsAt && startsAt > body.expiresAt) {
      return NextResponse.json(
        { error: "Start date must be on or before the expiry date." },
        { status: 400 }
      );
    }

    let userId = existing.user_id;
    if (user.role === "admin" && typeof body.userId === "string" && body.userId) {
      const target = (await sql`select id from users where id = ${body.userId} limit 1`) as any[];
      if (!target[0]) {
        return NextResponse.json({ error: "Assigned user was not found." }, { status: 400 });
      }
      userId = body.userId;
    }

    const status = body.status === "archived" ? "archived" : "active";
    const updated = (await sql`
      update certificates
      set user_id = ${userId},
          certificate_name = ${certificateName},
          issuer = ${issuer},
          certificate_type = ${certificateType},
          serial_number = ${cleanText(body.serialNumber, 120)},
          starts_at = ${startsAt},
          expires_at = ${body.expiresAt},
          notes = ${cleanText(body.notes, 2000)},
          status = ${status},
          updated_at = now()
      where id = ${id}
      returning *
    `) as any[];

    return NextResponse.json({ ok: true, certificate: mapCertificate(updated[0]) });
  } catch (error) {
    console.error("Update certificate failed", error);
    return NextResponse.json(
      { error: "Unable to update this certificate." },
      { status: 500 }
    );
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
    return NextResponse.json({ error: "Invalid certificate id." }, { status: 400 });
  }

  try {
    const rows = (await sql`select user_id from certificates where id = ${id} limit 1`) as any[];
    if (!rows[0]) {
      return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
    }
    if (user.role !== "admin" && rows[0].user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await sql`delete from certificates where id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete certificate failed", error);
    return NextResponse.json(
      { error: "Unable to delete this certificate." },
      { status: 500 }
    );
  }
}
