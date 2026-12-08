import { changeRole } from "@/app/actions/auth";
import { PageHeader } from "@/components/app/AppShell";
import { requireUser } from "@/lib/auth/session";

const LABEL: Record<string, string> = { SELLER: "Espace vendeur", BUYER: "Espace acheteur", ADMIN: "Administration", AGENT: "IZIMMO PRO", SUPPORT: "Support" };

export default async function RolePage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Choisir un espace" />
      <div className="grid gap-3 sm:grid-cols-2">
        {user.roles.map((r) => (
          <form key={r} action={changeRole}><input type="hidden" name="role" value={r} /><button className={`btn w-full ${r === user.activeRole ? "btn-primary" : "btn-ghost"}`}>{LABEL[r] ?? r}</button></form>
        ))}
      </div>
    </>
  );
}
