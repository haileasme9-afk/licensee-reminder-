import RoleManager from "@/components/admin/RoleManager";
import { requireAdmin } from "@/lib/auth";
import { getAdminRoles } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = { title: "Roles & access" };

export default async function AdminRolesPage() {
  await requireAdmin();
  const roles = await getAdminRoles();

  return (
    <div className="space-y-8">
      <header className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300/80">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
          Roles &amp; access
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Create roles, rename them, choose their page access and assign
          accounts from the Admin Console. Only the built-in Admin role can
          access this console.
        </p>
      </header>

      <RoleManager roles={roles} />
    </div>
  );
}
