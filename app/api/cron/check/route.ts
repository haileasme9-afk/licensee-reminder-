import { NextResponse } from "next/server";

import { runExpiryCheck } from "@/lib/notify";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  const fromHeader = authorization.replace(/^Bearer\s+/i, "").trim();
  const fromQuery = new URL(request.url).searchParams.get("secret") ?? "";

  if (!secret || (fromHeader !== secret && fromQuery !== secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runExpiryCheck();
    return NextResponse.json({ ok: true, ranAt: new Date().toISOString(), result });
  } catch (error) {
    console.error("Cron expiry check failed", error);
    return NextResponse.json({ error: "Expiry check failed." }, { status: 500 });
  }
}
