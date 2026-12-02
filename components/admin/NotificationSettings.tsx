"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  BotIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  SendIcon,
  XCircleIcon,
} from "@/components/icons";

export default function NotificationSettings({
  defaultChatId,
  daysBefore,
  hasToken,
  tokenFromEnv,
}: {
  defaultChatId: string;
  daysBefore: number;
  hasToken: boolean;
  tokenFromEnv: boolean;
}) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [chatId, setChatId] = useState(defaultChatId);
  const [days, setDays] = useState(String(daysBefore));
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function save() {
    setSaving(true);
    setFeedback(null);
    try {
      const payload: Record<string, unknown> = {
        telegramDefaultChatId: chatId.trim(),
        notifyDaysBefore: Number(days),
      };
      if (token.trim()) payload.telegramBotToken = token.trim();

      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to save settings.",
        });
        return;
      }

      setToken("");
      setFeedback({ type: "success", text: "Notification settings saved." });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error — try again." });
    } finally {
      setSaving(false);
    }
  }

  async function sendTest() {
    setTesting(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/admin/telegram-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: chatId.trim() || undefined }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        chatId?: string;
      };
      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Telegram rejected the test message.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: `Test message sent to chat ${data.chatId ?? chatId}.`,
      });
    } catch {
      setFeedback({ type: "error", text: "Network error — try again." });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
            <BotIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">
              Telegram notifications
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              One bot, one chat ID — daily alerts go out at 09:00 UTC.
            </p>
          </div>
        </div>
        <span
          className={`badge ${
            hasToken
              ? "border border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
              : "border border-amber-400/25 bg-amber-400/10 text-amber-300"
          }`}
        >
          {hasToken ? "Connected" : "Not configured"}
        </span>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <div>
            <label className="label" htmlFor="botToken">
              Bot token
            </label>
            <input
              id="botToken"
              type="password"
              className="input font-mono text-xs"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder={
                hasToken
                  ? "•••••••••• saved — leave blank to keep it"
                  : "123456789:AAH…"
              }
              autoComplete="off"
            />
            {tokenFromEnv ? (
              <p className="mt-1.5 text-[11px] text-amber-300/80">
                A token is set via the TELEGRAM_BOT_TOKEN environment variable and
                takes precedence over this field.
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-slate-600">
                Create a bot with <span className="text-slate-400">@BotFather</span>{" "}
                on Telegram to get a token.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="defaultChat">
                Default chat ID
              </label>
              <input
                id="defaultChat"
                className="input"
                value={chatId}
                onChange={(event) => setChatId(event.target.value)}
                placeholder="e.g. -1001234567890"
                inputMode="numeric"
              />
              <p className="mt-1.5 text-[11px] text-slate-600">
                Used when a member hasn&apos;t added their own chat ID.
              </p>
            </div>
            <div>
              <label className="label" htmlFor="notifyDays">
                Warn me{" "}
                <span className="text-slate-500">(days before expiry)</span>
              </label>
              <input
                id="notifyDays"
                type="number"
                min={1}
                max={365}
                className="input"
                value={days}
                onChange={(event) => setDays(event.target.value)}
              />
              <p className="mt-1.5 text-[11px] text-slate-600">
                Recommended: 30 days. Alerts repeat daily during this window.
              </p>
            </div>
          </div>

          {feedback ? (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm ${
                feedback.type === "success"
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-500/25 bg-rose-500/10 text-rose-300"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              {feedback.text}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={() => void save()}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save settings"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void sendTest()}
              disabled={testing}
            >
              <SendIcon className="h-4 w-4" />
              {testing ? "Sending…" : "Send test message"}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 lg:col-span-2">
          <h3 className="text-sm font-semibold text-white">Quick setup</h3>
          <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-400">
            <li className="flex gap-2">
              <span className="text-brand-300">1.</span>
              Message <span className="text-slate-200">@BotFather</span>, send{" "}
              <code className="rounded bg-white/[0.06] px-1 text-[11px]">/newbot</code>
              , copy the token.
            </li>
            <li className="flex gap-2">
              <span className="text-brand-300">2.</span>
              Open your new bot and press <span className="text-slate-200">Start</span>.
            </li>
            <li className="flex gap-2">
              <span className="text-brand-300">3.</span>
              Send any message to{" "}
              <span className="text-slate-200">@userinfobot</span> to get your chat
              ID.
            </li>
            <li className="flex gap-2">
              <span className="text-brand-300">4.</span>
              Paste both values here and hit the test button.
            </li>
          </ol>
          <a
            href="https://core.telegram.org/bots/tutorial"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-300 hover:text-brand-200"
          >
            Telegram bot docs
            <ExternalLinkIcon className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
