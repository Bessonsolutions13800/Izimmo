"use client";
import { useState } from "react";

type Zone = { key: string; label: string; idea: string; budget: string; note: string; shape: React.ReactNode };

const Z = (d: string) => d;
const ZONES: Zone[] = [
  { key: "salon", label: "Salon", idea: "Ouvrir sur la cuisine, home staging, nouvelle lumière", budget: "3 000 – 15 000 €", note: "Vérifier si le mur est porteur.", shape: <rect x="250" y="300" width="200" height="130" /> },
  { key: "cuisine", label: "Cuisine", idea: "Îlot central, façades sauge, plan en chêne", budget: "8 000 – 25 000 €", note: "Simulation avec produits de catalogues autorisés.", shape: <rect x="450" y="300" width="170" height="130" /> },
  { key: "chambres", label: "Chambres", idea: "Dressing intégré, tête de lit, rangements", budget: "1 500 – 6 000 €", note: "", shape: <rect x="250" y="175" width="200" height="125" /> },
  { key: "sdb", label: "Salle de bain", idea: "Douche à l'italienne, double vasque", budget: "7 000 – 18 000 €", note: "", shape: <rect x="450" y="175" width="170" height="125" /> },
  { key: "garage", label: "Garage", idea: "Chambre supplémentaire ou studio indépendant", budget: "18 000 – 35 000 €", note: "Déclaration préalable, règles de stationnement du PLU.", shape: <rect x="620" y="320" width="150" height="110" /> },
  { key: "combles", label: "Combles", idea: "Suite parentale sous rampants", budget: "25 000 – 50 000 €", note: "Hauteur minimale et état de la charpente à vérifier.", shape: <polygon points={Z("250,175 435,70 620,175")} /> },
  { key: "terrasse", label: "Terrasse", idea: "Pergola bioclimatique, cuisine d'été", budget: "6 000 – 20 000 €", note: "", shape: <rect x="140" y="400" width="110" height="30" /> },
  { key: "jardin", label: "Jardin", idea: "Plantations méditerranéennes, éclairage", budget: "3 000 – 15 000 €", note: "", shape: <rect x="20" y="430" width="860" height="50" /> },
  { key: "facade", label: "Façade", idea: "Enduit, menuiseries anthracite, isolation par l'extérieur", budget: "15 000 – 40 000 €", note: "Peut améliorer le DPE ; aides selon éligibilité.", shape: <rect x="236" y="170" width="14" height="260" /> },
  { key: "dependances", label: "Dépendances", idea: "Abri transformé en bureau de jardin", budget: "10 000 – 30 000 €", note: "Autorisation selon surface créée.", shape: <rect x="790" y="360" width="80" height="70" /> },
];

export function PotentialHouse() {
  const [sel, setSel] = useState(ZONES[4]);
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.4fr_1fr]">
      <svg viewBox="0 0 900 490" className="h-auto w-full" role="img" aria-label="Maison en coupe : choisissez une pièce pour voir son potentiel">
        <rect x="0" y="430" width="900" height="60" fill="#c9d4c5" />
        <polygon points="230,180 435,60 640,180" fill="#ebe6dc" stroke="#2a2d2b" strokeWidth="4" strokeLinejoin="round" />
        <rect x="250" y="175" width="370" height="255" fill="#fbfbf8" stroke="#2a2d2b" strokeWidth="4" />
        <line x1="250" y1="300" x2="620" y2="300" stroke="#2a2d2b" strokeWidth="4" />
        <line x1="450" y1="175" x2="450" y2="430" stroke="#2a2d2b" strokeWidth="4" />
        <rect x="620" y="320" width="150" height="110" fill="#ebe6dc" stroke="#2a2d2b" strokeWidth="4" />
        <rect x="790" y="360" width="80" height="70" fill="#d8cfc0" stroke="#2a2d2b" strokeWidth="4" />
        <rect x="140" y="400" width="110" height="30" fill="#d8cfc0" stroke="#2a2d2b" strokeWidth="3" />
        <circle cx="80" cy="390" r="40" fill="#93a88f" /><rect x="76" y="420" width="8" height="12" fill="#2a2d2b" />
        {ZONES.map((z) => (
          <g key={z.key} onClick={() => setSel(z)} className="cursor-pointer" fill={sel.key === z.key ? "#1e3b2f" : "transparent"} fillOpacity={sel.key === z.key ? 0.22 : 0} stroke={sel.key === z.key ? "#1e3b2f" : "none"} strokeWidth="5">
            {z.shape}
          </g>
        ))}
      </svg>
      <div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pièces et espaces">
          {ZONES.map((z) => (
            <button key={z.key} role="tab" aria-selected={sel.key === z.key} onClick={() => setSel(z)}
              className={`btn btn-sm ${sel.key === z.key ? "btn-primary" : "btn-ghost"}`}>{z.label}</button>
          ))}
        </div>
        <div className="mt-8" role="tabpanel" aria-live="polite">
          <h3 className="display-m">{sel.label}</h3>
          <p className="mt-3 text-lg">{sel.idea}</p>
          <p className="mt-4 font-[family-name:var(--font-display)] text-3xl text-[var(--color-foret)]">{sel.budget}</p>
          <p className="text-sm text-[var(--color-ardoise)]">Budget indicatif, à confirmer par des devis de professionnels.</p>
          {sel.note && <p className="notice mt-5">{sel.note}</p>}
        </div>
      </div>
    </div>
  );
}
