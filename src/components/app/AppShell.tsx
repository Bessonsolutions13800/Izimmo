import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { changeRole, logout } from "@/app/actions/auth";
import type { CurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { NavLink } from "./NavLink";

const ROLE_LABEL: Record<string, string> = {
  SELLER: "Vendeur", BUYER: "Acheteur", AGENT: "Agent immobilier", AGENCY_ADMIN: "Agence", OWNER_UNDER_MANDATE: "Propriétaire sous mandat",
  PARTNER: "Partenaire", RETAILER: "Enseigne", ADMIN: "Administrateur", SALES: "Équipe commerciale", SUPPORT: "Support",
};

const MENUS: Record<string, [string, string][]> = {
  SELLER: [["/espace/vendeur", "Tableau de bord"], ["/espace/vendeur/biens", "Mes biens"], ["/espace/vendeur/questions", "Questions des acheteurs"], ["/espace/vendeur/conversations", "Conversations"], ["/espace/vendeur/visites", "Visites"], ["/espace/vendeur/offres", "Offres"], ["/espace/vendeur/abonnement", "Abonnement"]],
  BUYER: [["/espace/acheteur", "Tableau de bord"], ["/espace/acheteur/projets", "Mes projets"], ["/biens", "Rechercher"], ["/espace/acheteur/favoris", "Favoris"], ["/espace/acheteur/visites", "Mes visites"]],
  ADMIN: [["/espace/admin", "Pilotage"], ["/espace/admin/reglages", "Offres et fonctionnalités"]],
  AGENT: [["/espace/pro", "IZIMMO PRO"]],
};

export async function AppShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } });
  const menu = MENUS[user.activeRole] ?? MENUS.BUYER;
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-[var(--color-mineral)] bg-[var(--color-papier)] lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5"><Logo /></div>
        <nav aria-label="Menu de l'espace" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible">
          {menu.map(([href, label]) => <NavLink key={href} href={href}>{label}</NavLink>)}
          <NavLink href="/espace/notifications">Notifications{unread > 0 && <span className="ml-auto rounded-full bg-[var(--color-foret)] px-2 text-xs text-[var(--color-papier)]">{unread}</span>}</NavLink>
        </nav>
        <div className="hidden space-y-3 border-t border-[var(--color-mineral-2)] p-4 lg:block">
          <p className="text-sm"><span className="font-semibold">{user.firstName} {user.lastName}</span><br /><span className="text-[var(--color-ardoise)]">{user.email}</span></p>
          {user.roles.length > 1 && (
            <form action={changeRole} className="flex gap-2">
              <label className="sr-only" htmlFor="role">Espace</label>
              <select id="role" name="role" defaultValue={user.activeRole} className="input !min-h-9 !py-1 text-sm">
                {user.roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
              <button className="btn btn-sm btn-ghost">Ouvrir</button>
            </form>
          )}
          <form action={logout}><button className="text-sm text-[var(--color-ardoise)] underline underline-offset-4">Se déconnecter</button></form>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--color-mineral)] px-5 py-3 lg:hidden">
          <span className="text-sm font-semibold">{ROLE_LABEL[user.activeRole]}</span>
          <div className="flex gap-3">
            {user.roles.length > 1 && <Link href="/espace/role" className="text-sm underline">Changer d'espace</Link>}
            <form action={logout}><button className="text-sm underline">Déconnexion</button></form>
          </div>
        </div>
        <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-12">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display-m">{title}</h1>
        {subtitle && <p className="mt-2 text-[var(--color-ardoise)]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="panel-quiet grid place-items-start gap-3 p-8">
      <p className="font-[family-name:var(--font-display)] text-xl text-[var(--color-foret)]">{title}</p>
      {children && <div className="max-w-[60ch] text-[var(--color-ardoise)]">{children}</div>}
      {action}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="py-1">
      <p className="text-sm text-[var(--color-ardoise)]">{label}</p>
      <p className="font-[family-name:var(--font-display)] text-3xl font-semibold tabular-nums text-[var(--color-foret)]">{value}</p>
      {hint && <p className="text-xs text-[var(--color-ardoise)]">{hint}</p>}
    </div>
  );
}
