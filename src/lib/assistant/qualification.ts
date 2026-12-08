/**
 * Machine à états de qualification acheteur, entièrement déterministe.
 * Les réponses sont déclaratives ; on ne repose jamais une question déjà renseignée.
 * Aucun critère discriminatoire : on qualifie le projet immobilier, pas la personne.
 */
import { extractAmount, extractEmail, extractPhone, extractYesNo, normalize } from "./intents";

export type QualificationData = {
  displayName?: string;
  email?: string;
  phone?: string;
  budget?: number;
  financingStatus?: "cash" | "loan_approved" | "loan_in_progress" | "not_started";
  timeline?: "asap" | "3_months" | "6_months" | "later";
  needsToSell?: boolean;
};

export type WorkflowState = {
  mode: "idle" | "qualifying";
  step?: QualStep;
  data: QualificationData;
  afterQualification?: "book_visit";
};

export type QualStep = "budget" | "financing" | "timeline" | "needsToSell" | "name" | "email";

const ORDER: QualStep[] = ["budget", "financing", "timeline", "needsToSell", "name", "email"];

const QUESTIONS: Record<QualStep, { text: string; quickReplies?: string[] }> = {
  budget: { text: "Pour préparer au mieux la visite : quel est votre budget global pour ce projet ?", quickReplies: ["300 000 €", "400 000 €", "500 000 €"] },
  financing: {
    text: "Où en est votre financement ?",
    quickReplies: ["Achat comptant", "Accord de principe obtenu", "Dossier en cours", "Pas encore commencé"],
  },
  timeline: { text: "Dans quel délai souhaitez-vous acheter ?", quickReplies: ["Dès que possible", "Sous 3 mois", "Sous 6 mois", "Plus tard"] },
  needsToSell: { text: "Devez-vous vendre un bien avant d'acheter ?", quickReplies: ["Oui", "Non"] },
  name: { text: "Sous quel nom puis-je annoncer votre visite au vendeur ?" },
  email: { text: "Et à quelle adresse e-mail puis-je vous envoyer la confirmation ?" },
};

export const emptyWorkflow = (): WorkflowState => ({ mode: "idle", data: {} });

export function isKnown(data: QualificationData, step: QualStep): boolean {
  switch (step) {
    case "budget": return data.budget != null;
    case "financing": return data.financingStatus != null;
    case "timeline": return data.timeline != null;
    case "needsToSell": return data.needsToSell != null;
    case "name": return !!data.displayName;
    case "email": return !!data.email;
  }
}

export function nextStep(data: QualificationData): QualStep | null {
  return ORDER.find((s) => !isKnown(data, s)) ?? null;
}

export function questionFor(step: QualStep) {
  return QUESTIONS[step];
}

function parseFinancing(t: string): QualificationData["financingStatus"] | null {
  if (/comptant|cash|sans pret|fonds propres/.test(t)) return "cash";
  if (/accord|valide|obtenu|attestation/.test(t)) return "loan_approved";
  if (/en cours|courtier|banque|dossier|simulation/.test(t)) return "loan_in_progress";
  if (/pas encore|pas commence|rien|aucun|non/.test(t)) return "not_started";
  return null;
}

function parseTimeline(t: string): QualificationData["timeline"] | null {
  if (/des que possible|rapidement|vite|urgent|immediat|asap/.test(t)) return "asap";
  if (/3 mois|trois mois|1 mois|2 mois|deux mois/.test(t)) return "3_months";
  if (/6 mois|six mois|4 mois|5 mois|semestre/.test(t)) return "6_months";
  if (/plus tard|an|annee|pas presse|1 an/.test(t)) return "later";
  return null;
}

/** Applique une réponse libre à l'étape attendue. Renvoie `false` si la réponse n'est pas comprise. */
export function applyAnswer(state: WorkflowState, step: QualStep, raw: string): boolean {
  const t = normalize(raw);
  const d = state.data;
  switch (step) {
    case "budget": { const v = extractAmount(raw); if (v) { d.budget = v; return true; } return false; }
    case "financing": { const v = parseFinancing(t); if (v) { d.financingStatus = v; return true; } return false; }
    case "timeline": { const v = parseTimeline(t); if (v) { d.timeline = v; return true; } return false; }
    case "needsToSell": { const v = extractYesNo(raw); if (v != null) { d.needsToSell = v; return true; } return false; }
    case "name": {
      const name = raw.trim().replace(/^(je m['’ ]?appelle|je suis|moi c['’ ]?est|c['’ ]?est)\s+/i, "").slice(0, 60);
      if (name.length >= 2 && !/\d/.test(name)) { d.displayName = name; return true; } return false;
    }
    case "email": {
      const email = extractEmail(raw); const phone = extractPhone(raw);
      if (phone) d.phone = phone;
      if (email) { d.email = email.toLowerCase(); return true; } return false;
    }
  }
}

/** Capte au passage les informations données spontanément (ex. « budget 350k »). */
export function captureOpportunistic(state: WorkflowState, raw: string) {
  const t = normalize(raw);
  if (state.data.budget == null && /budget|j ai|maximum|max|jusqu a/.test(t)) {
    const v = extractAmount(raw);
    if (v) state.data.budget = v;
  }
  if (!state.data.email) { const e = extractEmail(raw); if (e) state.data.email = e.toLowerCase(); }
  if (!state.data.phone) { const p = extractPhone(raw); if (p) state.data.phone = p; }
}

/** Score de compatibilité du projet (0-100) — budget, financement, délai, contrainte de vente. */
export function qualificationScore(data: QualificationData, askingPrice: number | null): number {
  let score = 0;
  if (data.budget != null && askingPrice) {
    const ratio = data.budget / askingPrice;
    score += ratio >= 1 ? 40 : ratio >= 0.93 ? 30 : ratio >= 0.85 ? 15 : 0;
  }
  score += { cash: 30, loan_approved: 28, loan_in_progress: 18, not_started: 6 }[data.financingStatus ?? "not_started"] ?? 0;
  score += { asap: 15, "3_months": 13, "6_months": 8, later: 3 }[data.timeline ?? "later"] ?? 0;
  score += data.needsToSell === false ? 15 : data.needsToSell === true ? 6 : 0;
  return Math.min(100, score);
}

export const FINANCING_LABEL: Record<string, string> = {
  cash: "Achat comptant (déclaratif)",
  loan_approved: "Accord de principe bancaire (déclaratif)",
  loan_in_progress: "Financement en cours (déclaratif)",
  not_started: "Financement non commencé",
};
export const TIMELINE_LABEL: Record<string, string> = {
  asap: "Dès que possible", "3_months": "Sous 3 mois", "6_months": "Sous 6 mois", later: "Plus tard",
};
