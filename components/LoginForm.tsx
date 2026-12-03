"use client";

import { useState } from "react";

import { LockIcon, MailIcon, UserIcon, XCircleIcon } from "@/components/icons";

export default function LoginForm({ next }: { next?: string }) {
  const [screen, setScreen] = useState<"sign-in" | "request-code" | "reset-password">(
    "sign-in"
  );
  const [username, setUsername] = useState(
    process.env.NODE_ENV === "development" ? "admin" : ""
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(
    process.env.NODE_ENV === "development" ? "admin" : ""
  );
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function changeScreen(nextScreen: typeof screen) {
    setScreen(nextScreen);
    setError(null);
    setNotice(null);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (screen === "sign-in" && !username.trim()) {
      setError("Username is required.");
      return;
    }
    if (screen !== "sign-in" && !email.trim()) {
      setError("Account email is required.");
      return;
    }

    setLoading(true);
    try {
      if (screen === "request-code") {
        const response = await fetch("/api/auth/password-reset/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
          message?: string;
        };
        if (!response.ok) {
          setError(data.error ?? "Unable to request a reset code right now.");
          return;
        }

        setScreen("reset-password");
        setNotice(
          data.message ??
            "If the account exists and has a linked Telegram chat, a reset code has been sent."
        );
        return;
      }

      if (screen === "reset-password") {
        if (code.length !== 8 || !/^\d{8}$/.test(code)) {
          setError("Enter the 8-digit code sent to your Telegram chat.");
          return;
        }
        if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
          setError("Choose a password between 8 and 72 bytes.");
          return;
        }

        const response = await fetch("/api/auth/password-reset/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), code, password }),
        });
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        if (!response.ok) {
          setError(data.error ?? "Unable to reset your password.");
          return;
        }

        setScreen("sign-in");
        setCode("");
        setPassword("");
        setNotice("Password updated. Sign in with your new password.");
        return;
      }

      if (!password) {
        setError("Password is required.");
        return;
      }

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        role?: "admin" | "user";
      };
      if (!response.ok) {
        setError(data.error ?? "Unable to sign in right now.");
        return;
      }

      const safeNext =
        next && next.startsWith("/") && !next.startsWith("//") ? next : null;
      const destination = safeNext ?? "/dashboard";
      window.location.assign(destination);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6 sm:p-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-white">
          {screen === "sign-in"
            ? "Welcome back"
            : screen === "request-code"
              ? "Reset your password"
              : "Choose a new password"}
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          {screen === "sign-in"
            ? "Sign in to your license workspace."
            : screen === "request-code"
              ? "We’ll send a one-time code to the Telegram chat linked to your account."
              : "Enter the 8-digit code from Telegram and set a new password."}
        </p>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {notice ? (
          <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            {notice}
          </p>
        ) : null}

        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">
            <XCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}

        <div>
          <label
            className="label"
            htmlFor={screen === "sign-in" ? "username" : "email"}
          >
            {screen === "sign-in" ? "Username" : "Account email"}
          </label>
          <div className="relative">
            {screen === "sign-in" ? (
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            ) : (
              <MailIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            )}
            {screen === "sign-in" ? (
              <input
                id="username"
                type="text"
                className="input pl-9"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Username"
                autoComplete="username"
                required
              />
            ) : (
              <input
                id="email"
                type="email"
                className="input pl-9"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                disabled={screen === "reset-password"}
                required
              />
            )}
          </div>
        </div>

        {screen === "reset-password" ? (
          <div>
            <label className="label" htmlFor="reset-code">
              Telegram verification code
            </label>
            <input
              id="reset-code"
              className="input"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 8))
              }
              placeholder="8-digit code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
          </div>
        ) : null}

        {screen !== "request-code" ? (
          <div>
            <label className="label" htmlFor="password">
              {screen === "reset-password" ? "New password" : "Password"}
            </label>
            <div className="relative">
              <LockIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="password"
                type="password"
                className="input pl-9"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={
                  screen === "reset-password" ? "At least 8 characters" : "••••••••"
                }
                autoComplete={screen === "sign-in" ? "current-password" : "new-password"}
                required
              />
            </div>
          </div>
        ) : null}

        {screen === "sign-in" ? (
          <button
            type="button"
            onClick={() => changeScreen("request-code")}
            className="text-sm text-brand-300 transition hover:text-brand-200"
          >
            Forgot password?
          </button>
        ) : null}

        <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
          {loading
            ? "Please wait…"
            : screen === "sign-in"
              ? "Sign in"
              : screen === "request-code"
                ? "Send reset code"
                : "Reset password"}
        </button>

        {screen !== "sign-in" ? (
          <button
            type="button"
            onClick={() => changeScreen("sign-in")}
            className="w-full py-1 text-sm text-slate-400 transition hover:text-slate-200"
          >
            Back to sign in
          </button>
        ) : null}
      </form>
    </div>
  );
}
