import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";

import { getTelegramConfig, sendTelegramMessage } from "@/lib/telegram";
import { sql } from "@/lib/db";
import { hashResetCode, hashResetEmail } from "@/lib/password-reset";
import { isEmail } from "@/lib/validate";

const genericResponse = {
  ok: true,
  message:
    "If the account exists and has a linked Telegram chat, a reset code has been sent.",
};

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { email?: unknown }
      | null;
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!isEmail(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const emailHash = hashResetEmail(email);
    const recent = (await sql`
      select
        count(*)::int as count,
        max(created_at) as last_request_at
      from password_reset_requests
      where email_hash = ${emailHash}
        and created_at > now() - interval '1 hour'
    `) as Array<{ count: number; last_request_at: Date | null }>;

    const lastRequestAt = recent[0]?.last_request_at;
    if (
      recent[0]?.count >= 3 ||
      (lastRequestAt &&
        Date.now() - new Date(lastRequestAt).getTime() < 60_000)
    ) {
      return NextResponse.json(genericResponse);
    }

    await sql`
      delete from password_reset_requests
      where created_at < now() - interval '24 hours'
    `;

    const users = (await sql`
      select id, telegram_chat_id
      from users
      where lower(email) = ${email}
      limit 1
    `) as Array<{ id: string; telegram_chat_id: string | null }>;
    const user = users[0];
    const telegram = await getTelegramConfig();
    const canSend = Boolean(user?.telegram_chat_id && telegram.token);

    if (user) {
      await sql`
        update password_reset_requests
        set used_at = now()
        where user_id = ${user.id} and used_at is null
      `;
    }

    const code = canSend
      ? randomInt(0, 100_000_000).toString().padStart(8, "0")
      : null;
    const codeHash = code && user ? hashResetCode(user.id, code) : null;
    const expiresInSeconds = 10 * 60;
    const rows = (await sql`
      insert into password_reset_requests (
        email_hash, user_id, code_hash, expires_at
      )
      values (
        ${emailHash},
        ${user?.id ?? null},
        ${codeHash},
        ${codeHash ? new Date(Date.now() + expiresInSeconds * 1000) : null}
      )
      returning id
    `) as Array<{ id: string }>;

    if (code && user?.telegram_chat_id) {
      const result = await sendTelegramMessage(
        telegram.token,
        user.telegram_chat_id,
        `Your LicenseGuard password reset code is ${code}. It expires in 10 minutes. If you did not request this, ignore this message.`
      );
      if (!result.ok) {
        await sql`
          update password_reset_requests
          set used_at = now()
          where id = ${rows[0].id}
        `;
        console.error("Password reset Telegram delivery failed", result.error);
      }
    }

    return NextResponse.json(genericResponse);
  } catch (error) {
    console.error("Password reset request failed", error);
    return NextResponse.json(
      { error: "Unable to request a reset code right now." },
      { status: 500 }
    );
  }
}
