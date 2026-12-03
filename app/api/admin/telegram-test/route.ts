import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import {
  getTelegramConfig,
  sendTelegramMessage,
} from "@/lib/telegram";

export async function POST(request: Request) {
  const admin = await getCurrentUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as
    | { chatId?: unknown; botToken?: unknown }
    | null;

  const config = await getTelegramConfig();
  const envToken = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
  const providedToken =
    typeof body?.botToken === "string" ? body.botToken.trim() : "";
  const token = envToken || providedToken || config.token;
  const chatId =
    (typeof body?.chatId === "string" && body.chatId.trim()) ||
    config.defaultChatId ||
    admin.telegramChatId ||
    "";

  if (!token) {
    return NextResponse.json(
      { error: "Add a Telegram bot token first, then try again." },
      { status: 400 }
    );
  }
  if (!chatId) {
    return NextResponse.json(
      { error: "Add a chat ID (yours or a default one) to send the test." },
      { status: 400 }
    );
  }

  const result = await sendTelegramMessage(
    token,
    chatId,
    "✅ <b>AsmeTech is connected.</b>\n\nThis is a test notification. Expiry reminders will arrive here."
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error ?? "Telegram rejected the message." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, chatId });
}
