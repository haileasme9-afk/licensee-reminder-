import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { cleanText } from "@/lib/validate";

export async function PATCH(request: Request) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const updates: Array<[string, string]> = [];

    if ("telegramBotToken" in body) {
      updates.push(["telegram_bot_token", cleanText(body.telegramBotToken, 200) ?? ""]);
    }
    if ("telegramDefaultChatId" in body) {
      updates.push([
        "telegram_default_chat_id",
        cleanText(body.telegramDefaultChatId, 64) ?? "",
      ]);
    }
    if ("notifyDaysBefore" in body) {
      const parsed = Number.parseInt(String(body.notifyDaysBefore ?? ""), 10);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 365) {
        return NextResponse.json(
          { error: "Notification window must be between 1 and 365 days." },
          { status: 400 }
        );
      }
      updates.push(["notify_days_before", String(parsed)]);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    for (const [key, value] of updates) {
      await sql`
        insert into app_settings (key, value, updated_at)
        values (${key}, ${value}, now())
        on conflict (key) do update
        set value = excluded.value, updated_at = now()
      `;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Update settings failed", error);
    return NextResponse.json({ error: "Unable to save settings." }, { status: 500 });
  }
}
