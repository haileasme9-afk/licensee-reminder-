import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { getAllLicenses, getLicensesForUser, mapLicense } from "@/lib/data";
import { sql } from "@/lib/db";
import { hasPageAccess } from "@/lib/page-access";
import { cleanText, isDateString, toInt, toNumberOrNull } from "@/lib/validate";

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPageAccess(user, "certificates")) {
    return NextResponse.json({ error: "Certificate inventory access is required." }, { status: 403 });
  }

  const licenses =
    user.role === "admin" ? await getAllLicenses() : await getLicensesForUser(user.id);

  return NextResponse.json({ licenses });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPageAccess(user, "certificates")) {
    return NextResponse.json({ error: "Certificate inventory access is required." }, { status: 403 });
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const productName = cleanText(body.productName, 120);
    if (!productName) {
      return NextResponse.json({ error: "Product name is required." }, { status: 400 });
    }

    if (!isDateString(body.expiresAt)) {
      return NextResponse.json({ error: "A valid expiry date is required." }, { status: 400 });
    }

    const seats = Math.min(1_000_000, Math.max(1, toInt(body.seats, 1)));
    const cost = toNumberOrNull(body.cost);
    if (cost !== null && cost < 0) {
      return NextResponse.json({ error: "Cost cannot be negative." }, { status: 400 });
    }

    const purchasedAt = isDateString(body.purchasedAt) ? body.purchasedAt : null;
    const currency =
      typeof body.currency === "string" && /^[A-Za-z]{3}$/.test(body.currency.trim())
        ? body.currency.trim().toUpperCase()
        : "USD";

    let userId = user.id;
    if (user.role === "admin" && typeof body.userId === "string" && body.userId) {
      const target = (await sql`select id from users where id = ${body.userId} limit 1`) as any[];
      if (!target[0]) {
        return NextResponse.json({ error: "Assigned user was not found." }, { status: 400 });
      }
      userId = body.userId;
    }

    const rows = (await sql`
      insert into licenses (
        user_id, product_name, vendor, license_key, seats, cost, currency,
        purchased_at, expires_at, notes
      )
      values (
        ${userId}, ${productName}, ${cleanText(body.vendor, 120)},
        ${cleanText(body.licenseKey, 240)}, ${seats}, ${cost}, ${currency},
        ${purchasedAt}, ${body.expiresAt}, ${cleanText(body.notes, 2000)}
      )
      returning *
    `) as any[];

    return NextResponse.json({ ok: true, license: mapLicense(rows[0]) }, { status: 201 });
  } catch (error) {
    console.error("Create license failed", error);
    return NextResponse.json(
      { error: "Unable to save this license right now." },
      { status: 500 }
    );
  }
}
