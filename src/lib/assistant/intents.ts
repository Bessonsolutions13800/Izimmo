/**
 * Étape 1 du routeur : détection d'intention déterministe (expressions régulières).
 * Aucune dépendance serveur : testable unitairement.
 */

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9€\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type Intent =
  | "greeting"
  | "thanks"
  | "price"
  | "area"
  | "land_area"
  | "bedrooms"
  | "rooms"
  | "bathrooms"
  | "property_tax"
  | "charges"
  | "garage"
  | "parking"
  | "dpe"
  | "ges"
  | "energy_cost"
  | "fiber"
  | "pool"
  | "garden"
  | "heating"
  | "year_built"
  | "condition"
  | "works"
  | "orientation"
  | "location"
  | "condo"
  | "slots"
  | "book_visit"
  | "make_offer_howto"
  | "negotiation"
  | "human"
  | "potential"
  | "unknown";

type Rule = { intent: Intent; patterns: RegExp[] };

// L'ordre compte : les intentions sensibles (négociation, humain) passent en premier.
const RULES: Rule[] = [
  { intent: "negotiation", patterns: [/\b(negoci|negociable|baisser le prix|faire un geste|dernier prix|rabais|accepte(z|riez)? .*offre|offre a \d)/] },
  { intent: "human", patterns: [/\b(parler a (un|une|le|la) (humain|personne|proprietaire|vendeur)|joindre le vendeur|numero du vendeur|appeler le proprietaire)\b/] },
  { intent: "make_offer_howto", patterns: [/\b(comment|ou|procedure).{0,30}(faire|deposer|soumettre|envoyer).{0,10}(une )?offre\b/, /\bdeposer une offre\b/] },
  { intent: "slots", patterns: [/\b(creneau|creneaux|disponibilite|disponibilites|quand .*visiter|quels? (jours?|horaires?))\b/] },
  { intent: "book_visit", patterns: [/\b(visiter|visite|voir le bien|voir la maison|voir l appartement|rendez vous|rdv)\b/] },
  { intent: "property_tax", patterns: [/\btaxe fonciere\b/, /\bimpot foncier\b/] },
  { intent: "charges", patterns: [/\bcharges?\b/] },
  { intent: "energy_cost", patterns: [/\b(facture|cout|couts|budget) (d )?(energie|energetique|chauffage|electricite)\b/] },
  { intent: "dpe", patterns: [/\b(dpe|diagnostic de performance|classe energie|etiquette energie|performance energetique)\b/] },
  { intent: "ges", patterns: [/\b(ges|gaz a effet de serre|emissions?)\b/] },
  { intent: "price", patterns: [/\b(prix|combien (coute|vaut|ca coute)|tarif|montant demande|il coute|vendu a|a vendre a)\b/] },
  { intent: "land_area", patterns: [/\b(terrain|parcelle)\b.*\b(surface|taille|grand|m2|metres?)\b/, /\b(surface|taille) (du )?terrain\b/] },
  { intent: "area", patterns: [/\b(surface|superficie|m2|metres carres|combien de metres|taille)\b/] },
  { intent: "bedrooms", patterns: [/\b(chambres?)\b/] },
  { intent: "bathrooms", patterns: [/\b(salles? de (bain|bains|douche|d eau))\b/] },
  { intent: "rooms", patterns: [/\b(pieces?|combien de pieces|t\d|f\d)\b/] },
  { intent: "garage", patterns: [/\bgarage\b/] },
  { intent: "parking", patterns: [/\b(parking|stationnement|se garer|place de parking)\b/] },
  { intent: "fiber", patterns: [/\b(fibre|internet|connexion|debit|adsl)\b/] },
  { intent: "pool", patterns: [/\bpiscine\b/] },
  { intent: "garden", patterns: [/\b(jardin|exterieur|espace vert)\b/] },
  { intent: "heating", patterns: [/\b(chauffage|chauffe|pompe a chaleur|pac|chaudiere|radiateur)\b/] },
  { intent: "year_built", patterns: [/\b(annee de construction|construit(e)? en|date de construction|age de la maison|quel age)\b/] },
  { intent: "works", patterns: [/\b(travaux|renovation|renove|refait|refaite)\b/] },
  { intent: "condition", patterns: [/\b(etat (general|du bien)|en bon etat)\b/] },
  { intent: "orientation", patterns: [/\b(exposition|expose|orientation|oriente|ensoleill)/] },
  { intent: "condo", patterns: [/\b(copropriete|copro|syndic|lots?)\b/] },
  { intent: "potential", patterns: [/\b(potentiel|transformer|amenager|agrandir|extension|combles|chambre supplementaire)\b/] },
  { intent: "location", patterns: [/\b(ou se situe|ou se trouve|adresse|localisation|situe(e)? ou|quelle ville|quel quartier|dans quel secteur)\b/] },
  { intent: "thanks", patterns: [/^(merci|super merci|parfait merci|top merci|ok merci)\b/] },
  { intent: "greeting", patterns: [/^(bonjour|bonsoir|salut|hello|coucou)\b(?!.*\?)/] },
];

export function detectIntent(text: string): { intent: Intent; normalized: string } {
  const normalized = normalize(text);
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(normalized))) return { intent: rule.intent, normalized };
  }
  return { intent: "unknown", normalized };
}

/** Extrait un montant en euros (« 350 000 € », « 350k », « 1,2 M€ »). */
export function extractAmount(text: string): number | null {
  const t = text
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d)[\s\u00a0\u202f.](?=\d{3}\b)/g, "$1")
    .replace(/(\d),(\d)/g, "$1.$2");
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(k|m|millions?|mille)?\s*(?:€|euros?|e\b)?/);
  if (!m) return null;
  let value = parseFloat(m[1].replace(",", "."));
  const unit = m[2];
  if (unit === "k" || unit === "mille") value *= 1_000;
  if (unit === "m" || unit?.startsWith("million")) value *= 1_000_000;
  if (value < 10_000 || value > 50_000_000) return null;
  return Math.round(value);
}

export function extractEmail(text: string): string | null {
  return text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? null;
}

export function extractPhone(text: string): string | null {
  const m = text.replace(/[.\s-]/g, "").match(/(?:\+33|0)[1-9]\d{8}/);
  return m?.[0] ?? null;
}

export function extractYesNo(text: string): boolean | null {
  const t = normalize(text);
  if (/^(oui|yes|ouais|effectivement|tout a fait|exact|bien sur)\b/.test(t)) return true;
  if (/^(non|no|pas du tout|aucun|aucune|nope)\b/.test(t)) return false;
  return null;
}
