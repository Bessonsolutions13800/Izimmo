import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { TransformationScroll } from "@/components/home/TransformationScroll";
import { BeforeAfter } from "@/components/home/BeforeAfter";
import { Room } from "@/components/home/Room";
import { PotentialHouse } from "@/components/home/PotentialHouse";
import { AssistantDemo } from "@/components/home/AssistantDemo";

const HERO = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2400&q=80";
const STUDIO = "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=80";
const MATCH = "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=900&q=80";

const TIMELINE = [
  ["Annonce créée", "Saisie guidée, estimation indicative, texte proposé que vous validez."],
  ["Diagnostics réunis", "L'assistant liste ce qui manque avant publication."],
  ["Publication", "Fiche publique, lien de partage et assistant du bien actifs."],
  ["Questions et qualification", "Réponses 24 h/24, projets acheteurs qualifiés."],
  ["Visites", "Créneaux réservés sans double réservation, fiche de préparation."],
  ["Offres", "Réception, comparaison et contre-proposition par écrit."],
  ["Avant-contrat", "Compromis ou promesse chez le notaire, délai de rétractation."],
  ["Financement", "Suivi des conditions suspensives et des échéances."],
  ["Signature chez le notaire", "Acte authentique et remise des clés."],
];

const PARTNERS = ["Diagnostiqueurs", "Courtiers", "Banques", "Assurance habitation", "Assurance emprunteur", "Rénovation", "Artisans", "Architectes", "Maîtres d'œuvre", "Cuisinistes", "Menuisiers", "Piscinistes", "Paysagistes", "Déménageurs", "Nettoyage", "Débarras", "Énergie", "Internet", "Sécurité"];

const STUDIO_ITEMS = [
  { x: "28%", y: "62%", name: "Canapé trois places, velours sauge", price: 1290 },
  { x: "49%", y: "74%", name: "Table basse ronde en chêne", price: 349 },
  { x: "70%", y: "35%", name: "Suspension en lin naturel", price: 129 },
  { x: "84%", y: "60%", name: "Fauteuil cannage et bois", price: 459 },
];

export default function HomePage() {
  const studioTotal = STUDIO_ITEMS.reduce((s, i) => s + i.price, 0);
  return (
    <>
      {/* 1 — Hero */}
      <section className="relative flex min-h-svh flex-col justify-end overflow-hidden text-[var(--color-papier)]">
        <SiteHeader overlay />
        <Image src={HERO} alt="Maison contemporaine à la tombée du jour, jardin éclairé" fill loading="eager" fetchPriority="high" sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,35,28,.5)_0%,rgba(20,35,28,.15)_25%,rgba(20,35,28,.55)_50%,rgba(20,35,28,.9)_100%)] md:bg-[linear-gradient(180deg,rgba(20,35,28,.45)_0%,rgba(20,35,28,0)_30%,rgba(20,35,28,.2)_55%,rgba(20,35,28,.85)_100%)]" />
        <div className="wrap relative z-10 grid gap-10 pb-14 pt-40 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <h1 className="display-xl text-[var(--color-papier)]">Votre bien.<br />Votre vente.<br />Tout son potentiel.</h1>
            <p className="mt-6 max-w-[46ch] text-lg text-[var(--color-casse)]/90 md:text-xl">Valorisez votre bien, rencontrez les bons acheteurs et pilotez votre vente avec votre assistant immobilier personnel.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/inscription?profil=vendeur" className="btn btn-light">Je vends mon bien</Link>
              <Link href="/biens" className="btn btn-ghost !text-[var(--color-papier)]">Je recherche un bien</Link>
              <Link href="/pro" className="btn btn-ghost !text-[var(--color-papier)]">Je suis professionnel</Link>
            </div>
          </div>
          <Link href="/vendre" className="group block max-w-xs rounded-[var(--radius-panel)] bg-[var(--color-papier)] p-5 text-[var(--color-anthracite)]">
            <span className="block font-[family-name:var(--font-display)] text-5xl font-bold leading-none text-[var(--color-foret)]">9 €<span className="text-xl font-semibold"> TTC/mois</span></span>
            <span className="mt-2 block text-[.95rem]">Votre assistant de vente, l'estimation, l'agenda des visites et le suivi jusqu'au notaire. Sans commission sur le prix de vente.</span>
            <span className="mt-3 inline-block font-semibold text-[var(--color-foret)] underline-offset-4 group-hover:underline">Voir l'offre vendeur</span>
          </Link>
        </div>
      </section>

      {/* 2 — Transformation au scroll */}
      <section aria-labelledby="transfo"><h2 id="transfo" className="sr-only">Transformation d'une pièce</h2><TransformationScroll /></section>

      <section className="wrap grid items-center gap-10 py-24 md:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="display-l">Avant, après. Faites glisser.</h2>
          <p className="lead mt-5">Les acheteurs comparent l'état actuel et le potentiel du bien. Les photos originales restent toujours visibles et chaque simulation est signalée comme telle.</p>
        </div>
        <BeforeAfter before={<Room stage={0} idPrefix="ba-before" className="block h-auto w-full" />} after={<Room stage={6} idPrefix="ba-after" className="block h-auto w-full" />} />
      </section>

      {/* 3 — Potentiel */}
      <section className="bg-[var(--color-papier)] py-24">
        <div className="wrap">
          <h2 className="display-l max-w-[18ch]">Révélez ce que votre maison peut devenir.</h2>
          <p className="lead mt-5 mb-12">Chaque espace a son potentiel. Choisissez une pièce pour voir les transformations possibles et leur budget indicatif.</p>
          <PotentialHouse />
        </div>
      </section>

      {/* 4 — Assistant */}
      <section className="wrap grid items-center gap-14 py-24 lg:grid-cols-2">
        <div>
          <h2 className="display-l">Votre assistant répond pendant que vous vivez.</h2>
          <p className="lead mt-5">Il connaît votre bien, répond aux acheteurs jour et nuit, qualifie leur projet et réserve les visites dans vos disponibilités. Quand il ne sait pas, il vous pose la question et retient votre réponse.</p>
          <ul className="mt-8 space-y-3 text-[1.02rem]">
            <li>Il se présente toujours comme un assistant numérique.</li>
            <li>Il ne négocie pas et n'accepte aucune offre à votre place.</li>
            <li>La plupart des réponses viennent de vos données, sans IA générative.</li>
          </ul>
        </div>
        <AssistantDemo />
      </section>

      {/* 5 — Matching */}
      <section className="bg-[var(--color-mineral-2)] py-24">
        <div className="wrap">
          <h2 className="display-l">Le bon bien. Le bon acheteur.</h2>
          <div className="mt-12 grid items-center gap-6 lg:grid-cols-[1fr_auto_1fr]">
            <article className="panel overflow-hidden">
              <div className="relative aspect-[16/9]"><Image src={MATCH} alt="Maison à Istres" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" /></div>
              <div className="p-5">
                <p className="font-semibold">Maison 120 m², Istres</p>
                <p className="text-[var(--color-ardoise)]">3 chambres, garage de 18 m², jardin de 600 m², 349 000 €</p>
              </div>
            </article>
            <div className="text-center">
              <p className="font-[family-name:var(--font-display)] text-6xl font-bold text-[var(--color-foret)]">100</p>
              <p className="text-sm text-[var(--color-ardoise)]">compatibilité après transformation</p>
              <p className="mt-3 font-[family-name:var(--font-display)] text-3xl text-[var(--color-ardoise)]">86</p>
              <p className="text-sm text-[var(--color-ardoise)]">en l'état</p>
            </div>
            <article className="panel p-6">
              <p className="font-semibold">Projet de Léa</p>
              <dl className="mt-3 grid grid-cols-2 gap-y-2 text-[.95rem]">
                <dt className="text-[var(--color-ardoise)]">Budget</dt><dd>380 000 €</dd>
                <dt className="text-[var(--color-ardoise)]">Secteur</dt><dd>Istres, Salon</dd>
                <dt className="text-[var(--color-ardoise)]">Chambres</dt><dd>4 minimum</dd>
                <dt className="text-[var(--color-ardoise)]">Travaux</dt><dd>Jusqu'à 30 000 €</dd>
              </dl>
              <p className="notice mt-5">Le garage transformé en chambre comble l'écart : 18 000 à 28 000 € indicatifs, déclaration préalable à prévoir.</p>
            </article>
          </div>
          <p className="mt-8 max-w-[70ch] text-[var(--color-ardoise)]">Deux scores, calculés par des règles transparentes : le bien tel qu'il est, et le bien après transformation. Aucun critère personnel n'entre dans le calcul.</p>
        </div>
      </section>

      {/* 6 — Studio */}
      <section className="wrap py-24">
        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-photo)]">
            <Image src={STUDIO} alt="Séjour aménagé" fill sizes="(min-width:1024px) 60vw, 100vw" className="object-cover" />
            {STUDIO_ITEMS.map((it, i) => (
              <span key={it.name} style={{ left: it.x, top: it.y }} className="absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--color-papier)] text-sm font-bold text-[var(--color-foret)] shadow-lg ring-4 ring-[var(--color-papier)]/40">{i + 1}</span>
            ))}
          </div>
          <div>
            <h2 className="display-l">IZIMMO Studio</h2>
            <p className="lead mt-4">Aménagez une pièce avec des produits réels, voyez le budget se construire et comparez avant et après.</p>
            <ol className="mt-8 divide-y divide-[var(--color-mineral)] border-y border-[var(--color-mineral)]">
              {STUDIO_ITEMS.map((it, i) => (
                <li key={it.name} className="flex items-baseline justify-between gap-4 py-3">
                  <span><span className="mr-3 font-semibold text-[var(--color-sauge)]">{i + 1}</span>{it.name}</span>
                  <span className="tabular-nums font-semibold">{it.price.toLocaleString("fr-FR")} €</span>
                </li>
              ))}
              <li className="flex justify-between py-3 font-[family-name:var(--font-display)] text-xl text-[var(--color-foret)]"><span>Budget global</span><span className="tabular-nums">{studioTotal.toLocaleString("fr-FR")} €</span></li>
            </ol>
            <p className="mt-4 text-sm text-[var(--color-ardoise)]">Exemple illustratif. Les références d'enseignes apparaîtront uniquement avec des catalogues autorisés.</p>
          </div>
        </div>
      </section>

      {/* 7 — Multidiffusion */}
      <section className="bg-[var(--color-foret)] py-24 text-[var(--color-sauge-2)]">
        <div className="wrap">
          <h2 className="display-l max-w-[20ch] text-[var(--color-papier)]">Une fiche, plusieurs canaux.</h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              ["Portails immobiliers", "Publication, mise à jour du prix et retrait synchronisés depuis votre fiche, via des accès contractuels."],
              ["Réseaux sociaux", "Visuels et carrousels générés à partir de votre annonce, simulations clairement identifiées."],
              ["Régies publicitaires", "Campagnes locales avec budget plafonné, validées par vous avant toute dépense."],
            ].map(([t, d]) => (
              <div key={t} className="border-t border-white/20 pt-5">
                <h3 className="text-2xl text-[var(--color-papier)]">{t}</h3>
                <p className="mt-3">{d}</p>
              </div>
            ))}
          </div>
          <p className="mt-12 text-sm text-[var(--color-sauge)]">Les connecteurs sont en préparation. Aucun partenariat avec un portail ou une régie n'est annoncé à ce jour.</p>
        </div>
      </section>

      {/* 8 — Suivi de la vente */}
      <section className="wrap py-24">
        <h2 className="display-l max-w-[18ch]">De l'annonce à la signature chez le notaire.</h2>
        <ol className="relative mt-14 grid gap-x-8 gap-y-10 border-l-2 border-[var(--color-sauge)] pl-8 md:grid-cols-3 md:border-l-0 md:pl-0">
          {TIMELINE.map(([t, d], i) => (
            <li key={t} className="relative md:border-t-2 md:border-[var(--color-sauge)] md:pt-6">
              <span className="absolute -left-[2.6rem] top-0 grid h-7 w-7 place-items-center rounded-full bg-[var(--color-foret)] text-xs font-bold text-[var(--color-papier)] md:-top-[0.95rem] md:left-0">{i + 1}</span>
              <h3 className="text-xl">{t}</h3>
              <p className="mt-1 text-[var(--color-ardoise)]">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 9 — PRO et 10 — Partenaires */}
      <section className="bg-[var(--color-papier)] py-24">
        <div className="wrap grid gap-16 lg:grid-cols-2">
          <div>
            <h2 className="display-l">IZIMMO PRO</h2>
            <p className="mt-4 font-[family-name:var(--font-display)] text-4xl text-[var(--color-foret)]">299 € HT<span className="text-xl"> par mois</span></p>
            <p className="lead mt-4">Pour les agents, agences, mandataires et réseaux : CRM, mandats, portefeuille acheteurs, matching global, assistant multi-biens, collaboration inter-agences et studio de valorisation.</p>
            <Link href="/pro" className="btn btn-primary mt-8">Découvrir IZIMMO PRO</Link>
          </div>
          <div>
            <h2 className="display-l">Un écosystème autour de chaque projet</h2>
            <p className="lead mt-4">Quand un acheteur ou un vendeur en exprime le besoin, et avec son accord, IZIMMO le met en relation avec des professionnels de l'habitat.</p>
            <ul className="mt-6 flex flex-wrap gap-2">{PARTNERS.map((p) => <li key={p} className="chip chip-mineral">{p}</li>)}</ul>
          </div>
        </div>
      </section>

      {/* 11 — Conversion */}
      <section className="wrap py-28">
        <h2 className="display-xl max-w-[12ch]">Par où commencer ?</h2>
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/inscription?profil=vendeur" className="btn btn-primary h-16 text-base">Créer mon assistant immobilier</Link>
          <Link href="/biens" className="btn btn-ghost h-16 text-base">Trouver mon futur logement</Link>
          <Link href="/pro" className="btn btn-ghost h-16 text-base">Découvrir IZIMMO PRO</Link>
          <Link href="/partenaires" className="btn btn-ghost h-16 text-base">Devenir partenaire</Link>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
