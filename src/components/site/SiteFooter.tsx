import Link from "next/link";
import { Logo } from "./Logo";

const COLS = [
  { title: "Particuliers", links: [["/vendre", "Vendre mon bien"], ["/biens", "Rechercher un bien"], ["/studio", "IZIMMO Studio"], ["/fonctionnement", "Fonctionnement"]] },
  { title: "Professionnels", links: [["/pro", "IZIMMO PRO"], ["/partenaires", "IZIMMO Partners"], ["/multidiffusion", "Multidiffusion"], ["/tarifs", "Tarifs"]] },
  { title: "Ressources", links: [["/guides", "Guides immobiliers"], ["/faq", "Questions fréquentes"], ["/contact", "Contact"]] },
  { title: "Informations légales", links: [["/mentions-legales", "Mentions légales"], ["/conditions-generales", "Conditions générales"], ["/confidentialite", "Confidentialité"], ["/cookies", "Gestion des cookies"]] },
];

export function SiteFooter() {
  return (
    <footer className="bg-[var(--color-foret)] text-[var(--color-sauge-2)]">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="space-y-4">
          <Logo tone="papier" />
          <p className="max-w-[28ch] text-[var(--color-papier)] font-[family-name:var(--font-display)] text-xl leading-tight">Vendez mieux. Achetez autrement.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h2 className="mb-3 text-[.95rem] font-semibold text-[var(--color-papier)] font-[family-name:var(--font-sans)] tracking-normal">{c.title}</h2>
            <ul className="space-y-2 text-[.9rem]">
              {c.links.map(([href, label]) => <li key={href}><Link href={href} className="hover:text-[var(--color-papier)]">{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="wrap border-t border-white/10 py-6 text-[.8rem] text-[var(--color-sauge)]">
        IZIMMO est un éditeur de logiciel. L'assistant de chaque bien est un assistant numérique, et non un agent immobilier habilité. Estimations et simulations indicatives.
      </div>
    </footer>
  );
}
