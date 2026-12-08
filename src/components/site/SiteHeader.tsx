import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { Logo } from "./Logo";

const NAV = [
  { href: "/biens", label: "Acheter" },
  { href: "/vendre", label: "Vendre" },
  { href: "/pro", label: "Professionnels" },
  { href: "/tarifs", label: "Tarifs" },
];

export async function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const user = await getCurrentUser();
  const text = overlay ? "text-[var(--color-papier)]" : "text-[var(--color-foret)]";
  return (
    <header className={`${overlay ? "absolute inset-x-0 top-0 z-30" : "border-b border-[var(--color-mineral)] bg-[var(--color-casse)]"}`}>
      <div className="wrap flex h-18 items-center justify-between gap-6 py-4">
        <Logo tone={overlay ? "papier" : "foret"} />
        <nav aria-label="Navigation principale" className={`hidden items-center gap-7 text-[.95rem] font-medium md:flex ${text}`}>
          {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:underline underline-offset-4">{n.label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <Link href="/espace" className={`btn btn-sm ${overlay ? "btn-light" : "btn-primary"}`}>Mon espace</Link>
          ) : (
            <>
              <Link href="/connexion" className={`hidden text-[.95rem] font-medium sm:inline ${text} px-3`}>Connexion</Link>
              <Link href="/inscription" className={`btn btn-sm ${overlay ? "btn-light" : "btn-primary"}`}>Créer un compte</Link>
            </>
          )}
          <details className="relative md:hidden">
            <summary className={`list-none cursor-pointer rounded-full p-2 ${text}`} aria-label="Menu">
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </summary>
            <nav className="panel absolute right-0 top-12 z-40 grid w-56 gap-1 p-2 shadow-xl">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 hover:bg-[var(--color-mineral-2)]">{n.label}</Link>)}
              {!user && <Link href="/connexion" className="rounded-lg px-3 py-2 hover:bg-[var(--color-mineral-2)]">Connexion</Link>}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
