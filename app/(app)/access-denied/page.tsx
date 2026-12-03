import { requireUser } from "@/lib/auth";

export const metadata = { title: "No page access" };

export default async function AccessDeniedPage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <div className="card p-8 sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300/80">
          Access not configured
        </p>
        <h1 className="mt-3 text-2xl font-semibold text-white">
          No pages are enabled for your account
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Ask your workspace administrator to grant access to at least one page.
        </p>
      </div>
    </div>
  );
}
