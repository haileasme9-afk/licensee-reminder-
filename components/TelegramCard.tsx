"use client";

import { useState } from "react";

import { BotIcon, CheckCircleIcon, XCircleIcon } from "@/components/icons";

export default function TelegramCard({
  initialChatId,
}: {
  initialChatId: string | null;
}) {
  const [chatId, setChatId] = useState(initialChatId ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function save() {
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/account/telegram", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telegramChatId: chatId.trim() || null }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to save your chat ID.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: chatId.trim()
          ? "Saved. Certificate alerts and recovery codes can be sent to this Telegram chat."
          : "Removed. You'll no longer receive personal Telegram alerts or recovery codes.",
      });
    } catch {
      setFeedback({ type: "error", text: "Network error — try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
          <BotIcon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-white">
            Telegram connection
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Receive certificate expiry alerts and password recovery codes here.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <ol className="space-y-3 text-sm text-slate-400">
          <li className="flex gap-3">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-[10px] font-semibold text-slate-300">
              1
            </span>
            Open Telegram and start a chat with the workspace bot (your admin sets
            it up).
          </li>
          <li className="flex gap-3">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-[10px] font-semibold text-slate-300">
              2
            </span>
            Message <span className="font-mono text-xs text-slate-300">@userinfobot</span>{" "}
            to get your numeric chat ID.
          </li>
          <li className="flex gap-3">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-[10px] font-semibold text-slate-300">
              3
            </span>
            Paste it here and save. That&apos;s it.
          </li>
        </ol>

        <div>
          <label className="label" htmlFor="telegramChatId">
            Linked Telegram chat ID
          </label>
          <div className="flex gap-2">
            <input
              id="telegramChatId"
              className="input"
              value={chatId}
              onChange={(event) => setChatId(event.target.value)}
              placeholder="e.g. 123456789"
              inputMode="numeric"
            />
            <button
              type="button"
              onClick={() => void save()}
              className="btn-secondary shrink-0"
              disabled={saving}
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
          {feedback ? (
            <p
              className={`mt-2 flex items-start gap-1.5 text-xs ${
                feedback.type === "success" ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <XCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              {feedback.text}
            </p>
          ) : (
            <p className="mt-2 text-[11px] text-slate-600">
              Expiry alerts are sent once a day during the warning window. Password
              recovery codes are sent only to this linked chat.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
