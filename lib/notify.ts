import { sql } from "./db";
import { formatDate, toDateOnly } from "./date";
import { escapeHtml, getTelegramConfig, sendTelegramMessage } from "./telegram";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export interface ExpiryCheckResult {
  checked: number;
  notified: number;
  failed: number;
  skipped: number;
  daysBefore: number;
  details: string[];
}

function appUrl(): string {
  const explicit =
    process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || "";
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

function relativeLabel(days: number): string {
  if (days < 0) {
    const n = Math.abs(days);
    return `expired ${n} day${n === 1 ? "" : "s"} ago`;
  }
  if (days === 0) return "expires today";
  return `${days} day${days === 1 ? "" : "s"} left`;
}

export async function runExpiryCheck(): Promise<ExpiryCheckResult> {
  const config = await getTelegramConfig();
  const daysBefore = config.daysBefore;

  const rows = (await sql`
    select
      current_date::text as check_date,
      c.id, c.certificate_name, c.issuer, c.certificate_type,
      c.serial_number, c.expires_at, c.last_notified_at,
      (c.last_notified_at is null or c.last_notified_at::date < current_date) as should_notify,
      u.id as user_id, u.name as user_name, u.email as user_email,
      u.telegram_chat_id
    from certificates c
    join users u on u.id = c.user_id
    where c.status = 'active'
      and c.expires_at <= current_date + (${daysBefore}::int)
      and c.expires_at >= current_date - 7
    order by c.expires_at asc
  `) as Row[];

  const today = rows[0]?.check_date ?? new Date().toISOString().slice(0, 10);
  const pending = rows.filter((row) => row.should_notify);

  const result: ExpiryCheckResult = {
    checked: rows.length,
    notified: 0,
    failed: 0,
    skipped: 0,
    daysBefore,
    details: [],
  };

  if (rows.length === 0) {
    result.details.push(
      `No active certificates are due within the ${daysBefore}-day warning window.`
    );
    return result;
  }

  if (pending.length === 0) {
    result.details.push(
      "Nothing new to send — every expiring certificate was already reported today."
    );
    return result;
  }

  const groups = new Map<
    string,
    {
      userId: string;
      name: string;
      email: string;
      chatId: string | null;
      items: Row[];
    }
  >();

  for (const row of pending) {
    const key = String(row.user_id);
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(row);
    } else {
      groups.set(key, {
        userId: key,
        name: row.user_name ?? "there",
        email: row.user_email ?? "",
        chatId: row.telegram_chat_id ?? null,
        items: [row],
      });
    }
  }

  for (const group of groups.values()) {
    const chatId = (group.chatId || config.defaultChatId || "").trim();

    if (!config.token || !chatId) {
      const reason = !config.token
        ? "Telegram bot token is not configured"
        : "No Telegram chat ID for this user";
      result.skipped += group.items.length;
      result.details.push(`Skipped ${group.email}: ${reason}.`);

      for (const item of group.items) {
        await sql`
          insert into notifications (certificate_id, channel, status, message, error)
          values (${item.id}, 'telegram', 'skipped', null, ${reason})
        `;
      }
      continue;
    }

    const lines = group.items.slice(0, 20).map((item) => {
      const expiresAt = toDateOnly(item.expires_at) ?? "";
      const days = Math.round(
        (Date.parse(`${expiresAt}T00:00:00Z`) -
          Date.parse(`${today}T00:00:00Z`)) /
          86_400_000
      );
      const name = escapeHtml(String(item.certificate_name ?? "Certificate"));
      const issuer = item.issuer ? ` · ${escapeHtml(String(item.issuer))}` : "";
      const type = item.certificate_type
        ? ` (${escapeHtml(String(item.certificate_type))})`
        : "";
      const serial = item.serial_number
        ? `\n   <code>${escapeHtml(String(item.serial_number))}</code>`
        : "";
      return `• <b>${name}</b>${type}${issuer} — <b>${relativeLabel(days)}</b> (${formatDate(expiresAt)})${serial}`;
    });

    const extra =
      group.items.length > 20
        ? `\n…and ${group.items.length - 20} more.`
        : "";

    const text = [
      `🛡️ <b>AsmeTech — certificate expiry report</b>`,
      `Hi ${escapeHtml(String(group.name))}, ${group.items.length} certificate${group.items.length === 1 ? "" : "s"} need attention:`,
      "",
      ...lines,
      extra,
      "",
      `<a href="${appUrl()}/dashboard">Open the dashboard →</a>`,
    ]
      .filter((line) => line !== "")
      .join("\n");

    const send = await sendTelegramMessage(config.token, chatId, text);
    const preview = text.slice(0, 500);

    for (const item of group.items) {
      if (send.ok) {
        await sql`
          update certificates set last_notified_at = now(), updated_at = now()
          where id = ${item.id}
        `;
        await sql`
          insert into notifications (certificate_id, channel, status, message)
          values (${item.id}, 'telegram', 'sent', ${preview})
        `;
      } else {
        await sql`
          insert into notifications (certificate_id, channel, status, message, error)
          values (${item.id}, 'telegram', 'failed', ${preview}, ${send.error ?? "Unknown error"})
        `;
      }
    }

    if (send.ok) {
      result.notified += group.items.length;
      result.details.push(`Sent ${group.items.length} alert(s) to ${group.email} (chat ${chatId}).`);
    } else {
      result.failed += group.items.length;
      result.details.push(`Failed for ${group.email}: ${send.error}`);
    }
  }

  return result;
}
