"use client";

import { useState } from "react";

import {
  CheckCircleIcon,
  LockIcon,
  MailIcon,
  UserIcon,
  XCircleIcon,
} from "@/components/icons";

const demoAccounts = [
  {
    label: "Admin demo",
    email: "admin@licenseguard.app",
    password: "Admin123!",
  },
  {
    label: "Member demo",
    email: "demo@licenseguard.app",
    password: "Demo123!",
  },
];

export default function LoginForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function fillDemo(account: (typeof demoAccounts)[number]) {
    setMode("login");
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }
    if (mode === "register" && !name.trim()) {
      setError("Tell us your name.");
      return;
    }
    if (mode === "register" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        mode === "login" ? "/api/auth/login" : "/api/auth/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login"
              ? { email: email.trim(), password }
              : { name: name.trim(), email: email.trim(), password }
          ),
        }
      );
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
      const destination =
        safeNext ?? (data.role === "admin" ? "/admin" : "/dashboard");
      window.location.assign(destination);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="flex rounded-xl border border-white/10 bg-ink-950/60 p-1">
        {(
          [
            { key: "login", label: "Sign in" },
            { key: "register", label: "Create account" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setMode(tab.key);
              setError(null);
            }}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
              mode === tab.key
                ? "bg-white/10 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <h2 className="text-2xl font-semibold tracking-tight text-white">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          {mode === "login"
            ? "Sign in to your license workspace."
            : "Start tracking renewals in under a minute."}
        </p>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300">
            <XCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}

        {mode === "register" ? (
          <div>
            <label className="label" htmlFor="name">
              Full name
            </label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="name"
                className="input pl-9"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Jordan Lee"
                autoComplete="name"
              />
            </div>
          </div>
        ) : null}

        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <div className="relative">
            <MailIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="email"
              type="email"
              className="input pl-9"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <LockIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="password"
              type="password"
              className="input pl-9"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={mode === "register" ? "At least 8 characters" : "••••••••"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
            />
          </div>
        </div>

        <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
          {loading
            ? "Please wait…"
            : mode === "login"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <div className="mt-6 border-t border-white/[0.06] pt-5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Demo access
          </p>
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-600">
            <CheckCircleIcon className="h-3 w-3" />
            click to fill
          </span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemo(account)}
              className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-left transition hover:border-brand-400/30 hover:bg-white/[0.05]"
            >
              <p className="text-xs font-medium text-slate-200">{account.label}</p>
              <p className="mt-0.5 truncate text-[10px] text-slate-500">
                {account.email}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
