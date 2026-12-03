import { redirect } from "next/navigation";

import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/auth";
import { firstAccessiblePath } from "@/lib/page-access";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) {
    redirect(firstAccessiblePath(user));
  }

  const { next } = await searchParams;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10 sm:px-8">
      <div
        aria-hidden="true"
        className="tech-pattern pointer-events-none absolute inset-0"
      />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-600/20 blur-[100px] motion-safe:animate-float" />
      <div
        className="pointer-events-none absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-cyan-400/10 blur-[110px] motion-safe:animate-float"
        style={{ animationDelay: "-3s" }}
      />
      <div className="relative z-10 w-full max-w-md motion-safe:animate-fade-up">
        <LoginForm next={next} />
        <p className="mt-4 text-center text-xs text-slate-500">
          Powered By: <span className="font-medium text-brand-300">Asme</span>
        </p>
      </div>
    </main>
  );
}
