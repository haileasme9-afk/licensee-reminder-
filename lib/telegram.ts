import { getSettingsMap } from "./data";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export interface TelegramConfig {
  token: string;
  defaultChatId: string;
  daysBefore: number;
  source: "env" | "settings" | "none";
}

function clampDays(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed)) return 30;
  return Math.min(365, Math.max(1, parsed));
}

export async function getTelegramConfig(): Promise<TelegramConfig> {
  let settings: Record<string, string> = {};
  try {
    settings = await getSettingsMap();
  } catch {
    settings = {};
  }

  const envToken = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
  const envChat = (process.env.TELEGRAM_CHAT_ID ?? "").trim();
  const token = envToken || (settings.telegram_bot_token ?? "").trim();
  const defaultChatId =
    envChat || (settings.telegram_default_chat_id ?? "").trim();

  let source: TelegramConfig["source"] = "none";
  if (envToken || envChat) source = "env";
  else if (token || defaultChatId) source = "settings";

  return {
    token,
    defaultChatId,
    daysBefore: clampDays(settings.notify_days_before),
    source,
  };
}

export interface SendResult {
  ok: boolean;
  error?: string;
}

export async function sendTelegramMessage(
  token: string,
  chatId: string,
  text: string
): Promise<SendResult> {
  if (!token) {
    return { ok: false, error: "Telegram bot token is not configured." };
  }
  if (!chatId) {
    return { ok: false, error: "Telegram chat ID is not configured." };
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: text.slice(0, 4000),
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      }
    );

    const body = (await response.json().catch(() => null)) as
      | { ok?: boolean; description?: string }
      | null;

    if (!response.ok || !body?.ok) {
      return {
        ok: false,
        error: body?.description ?? `Telegram responded with HTTP ${response.status}`,
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown Telegram error",
    };
  }
}
