import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getAllCertificates, getCertificatesForUser, mapCertificate } from "@/lib/data";
import { sql } from "@/lib/db";
import { hasPageAccess } from "@/lib/page-access";
import { cleanText, isDateString } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPageAccess(user, "certificates")) {
    return NextResponse.json({ error: "Certificate inventory access is required." }, { status: 403 });
  }

  try {
    const certificates =
      user.role === "admin"
        ? await getAllCertificates()
        : await getCertificatesForUser(user.id);
    return NextResponse.json({ certificates });
  } catch (error) {
    console.error("Load certificates failed", error);
    return NextResponse.json(
      { error: "Unable to load certificates." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPageAccess(user, "add_certificate")) {
    return NextResponse.json({ error: "Add Certificate access is required." }, { status: 403 });
  }

  try {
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

    let userId = user.id;
    if (user.role === "admin" && typeof body.userId === "string" && body.userId) {
      const target = (await sql`select id from users where id = ${body.userId} limit 1`) as any[];
      if (!target[0]) {
        return NextResponse.json({ error: "Assigned user was not found." }, { status: 400 });
      }
      userId = body.userId;
    }

    const rows = (await sql`
      insert into certificates (
        user_id, certificate_name, issuer, certificate_type, serial_number,
        starts_at, expires_at, notes
      )
      values (
        ${userId}, ${certificateName}, ${issuer}, ${certificateType},
        ${cleanText(body.serialNumber, 120)}, ${startsAt}, ${body.expiresAt},
        ${cleanText(body.notes, 2000)}
      )
      returning *
    `) as any[];

    return NextResponse.json(
      { ok: true, certificate: mapCertificate(rows[0]) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create certificate failed", error);
    return NextResponse.json(
      { error: "Unable to save this certificate right now." },
      { status: 500 }
    );
  }
}
