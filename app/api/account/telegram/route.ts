import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { cleanText } from "@/lib/validate";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as
    | { telegramChatId?: unknown }
    | null;

  const chatId = cleanText(body?.telegramChatId, 64);

  try {
    await sql`update users set telegram_chat_id = ${chatId} where id = ${user.id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Update telegram chat id failed", error);
    return NextResponse.json({ error: "Unable to save your chat ID." }, { status: 500 });
  }
}
