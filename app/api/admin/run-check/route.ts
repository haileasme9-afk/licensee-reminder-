import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { runExpiryCheck } from "@/lib/notify";

export const maxDuration = 60;

export async function POST() {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const result = await runExpiryCheck();
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error("Manual expiry check failed", error);
    return NextResponse.json(
      { error: "The expiry check failed. Check the server logs for details." },
      { status: 500 }
    );
  }
}
