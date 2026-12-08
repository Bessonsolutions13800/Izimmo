import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tarifs", description: "Acheteur gratuit, Vendeur 9 € TTC par mois, PRO 299 € HT par mois. Sans commission sur le prix de vente.", alternates: { canonical: "/tarifs" } };

const FEATURES: Record<string, string[]> = {
  buyer: ["Recherche en l'état ou selon le potentiel", "Projets immobiliers et matching", "Favoris et alertes", "Échanges avec l'assistant de chaque bien", "Réservation de visites", "Offres écrites"],
  seller: ["Assistant immobilier personnel 24 h/24", "Estimation indicative", "Annonce proposée et validée par vous", "Qualification des acheteurs", "Agenda et fiches de visite", "Offres et suivi jusqu'au notaire", "Aucune commission sur le prix"],
  pro: ["CRM et gestion des mandats", "Portefeuille acheteurs et matching global", "Assistant multi-biens", "Collaboration inter-agences", "Studio de valorisation", "Gestion des collaborateurs"],
};
const CTA: Record<string, [string, string]> = { buyer: ["/inscription", "Créer mon compte"], seller: ["/inscription?profil=vendeur", "Créer mon assistant"], pro: ["/pro", "Découvrir IZIMMO PRO"] };

export default async function PricingPage() {
  const plans = await db.subscriptionPlan.findMany({ where: { active: true }, orderBy: { priceCents: "asc" } });
  return (
    <>
      <SiteHeader />
      <main className="wrap py-16">
        <h1 className="display-l max-w-[16ch]">Des tarifs simples, sans commission.</h1>
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <section key={p.id} className={`flex flex-col rounded-[var(--radius-panel)] p-7 ${p.audience === "seller" ? "bg-[var(--color-foret)] text-[var(--color-sauge-2)]" : "panel"}`}>
              <h2 className={`text-2xl ${p.audience === "seller" ? "!text-[var(--color-papier)]" : ""}`}>{p.name}</h2>
              <p className={`mt-4 font-[family-name:var(--font-display)] text-5xl font-semibold ${p.audience === "seller" ? "text-[var(--color-papier)]" : "text-[var(--color-foret)]"}`}>
                {p.priceCents ? `${(p.priceCents / 100).toLocaleString("fr-FR")} €` : "Gratuit"}
                {p.priceCents > 0 && <span className="text-lg font-normal"> {p.taxMode} par mois</span>}
              </p>
              <ul className="mt-6 flex-1 space-y-2">{(FEATURES[p.audience] ?? []).map((f) => <li key={f} className="flex gap-2"><span aria-hidden className="text-[var(--color-sauge)]">✓</span>{f}</li>)}</ul>
              {p.audience === "seller" && <p className="mt-4 text-sm">{p.includedProperties} bien inclus, {p.aiSimulationsPerMonth} simulations par mois.</p>}
              <Link href={CTA[p.audience][0]} className={`btn mt-8 ${p.audience === "seller" ? "btn-light" : "btn-primary"}`}>{CTA[p.audience][1]}</Link>
            </section>
          ))}
        </div>
        <p className="mt-10 max-w-[70ch] text-sm text-[var(--color-ardoise)]">Prix vendeur affiché toutes taxes comprises ; prix professionnel hors taxes. Abonnements mensuels sans engagement. Options (mise en avant, multidiffusion, simulations supplémentaires) proposées ultérieurement.</p>
      </main>
      <SiteFooter />
    </>
  );
}
