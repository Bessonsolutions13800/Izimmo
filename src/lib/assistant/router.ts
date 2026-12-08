/**
 * AI Router IZIMMO — ordre de traitement (section 10 du cahier des charges) :
 *  1. détection d'intention        6. cache exact
 *  2. moteur de règles             7. recherche sémantique
 *  3. réponses prédéfinies         8. modèle IA léger (si activé)
 *  4. données structurées du bien  9. modèle avancé (si nécessaire)
 *  5. recherche plein texte FAQ   10. intervention humaine (question en attente)
 *
 * Le routeur est pur : les accès base et IA sont injectés, ce qui le rend testable.
 */
import { detectIntent, type Intent } from "./intents";
import { answerFromFacts, INTENT_DEPENDENCIES, PREDEFINED, type PropertyFacts } from "./structured";
import {
  applyAnswer, captureOpportunistic, nextStep, questionFor, type WorkflowState,
} from "./qualification";

export type Stage =
  | "qualification" | "rules" | "predefined" | "structured" | "faq" | "cache" | "semantic" | "llm_light" | "llm_advanced" | "human";

export const NON_LLM_STAGES: Stage[] = ["qualification", "rules", "predefined", "structured", "faq", "cache", "semantic"];

export type RouterDeps = {
  searchFaq(normalized: string, raw: string): Promise<{ answer: string; score: number } | null>;
  getCached(normalized: string): Promise<string | null>;
  semanticSearch(raw: string): Promise<{ answer: string; similarity: number } | null>;
  llm?: (question: string, facts: PropertyFacts) => Promise<string | null>;
};

export type AssistantConfig = {
  confidentialTopics: string[];
  requireQualificationBeforeVisit: boolean;
  autonomy: "ANSWER_ONLY" | "ANSWER_AND_QUALIFY" | "ANSWER_QUALIFY_BOOK";
};

export type RouteResult = {
  answer: string;
  stage: Stage;
  intent: Intent;
  usedLlm: boolean;
  quickReplies?: string[];
  action?: "show_slots" | "handoff";
  createPending?: boolean;
  cache?: { normalized: string; dependsOn: string[] };
  workflow: WorkflowState;
};

export const SEMANTIC_THRESHOLD = 0.82;
export const FAQ_THRESHOLD = 0.12;

function startOrContinueQualification(wf: WorkflowState, prefix = ""): Pick<RouteResult, "answer" | "quickReplies" | "action"> {
  const step = nextStep(wf.data);
  if (!step) {
    wf.mode = "idle";
    wf.step = undefined;
    return { answer: `${prefix}Merci, j'ai tout ce qu'il me faut. Voici les créneaux disponibles :`.trim(), action: "show_slots" };
  }
  wf.mode = "qualifying";
  wf.step = step;
  const q = questionFor(step);
  return { answer: `${prefix}${q.text}`.trim(), quickReplies: q.quickReplies };
}

export async function routeMessage(
  raw: string,
  facts: PropertyFacts,
  config: AssistantConfig,
  workflow: WorkflowState,
  deps: RouterDeps,
): Promise<RouteResult> {
  const wf: WorkflowState = structuredClone(workflow);
  const { intent, normalized } = detectIntent(raw);
  captureOpportunistic(wf, raw);
  const base = { intent, usedLlm: false, workflow: wf };

  // Qualification en cours : la réponse attendue est prioritaire.
  if (wf.mode === "qualifying" && wf.step) {
    const understood = applyAnswer(wf, wf.step, raw);
    if (understood) {
      return { ...base, stage: "qualification", ...startOrContinueQualification(wf, "C'est noté. ") };
    }
    if (intent === "unknown") {
      const q = questionFor(wf.step);
      return { ...base, stage: "qualification", answer: `Je n'ai pas bien saisi. ${q.text}`, quickReplies: q.quickReplies };
    }
    // Sinon : l'acheteur pose une question au milieu de la qualification, on y répond puis on reprend.
  }

  const resume = (answer: string, stage: Stage, extra: Partial<RouteResult> = {}): RouteResult => {
    if (wf.mode === "qualifying" && wf.step) {
      const q = questionFor(wf.step);
      return { ...base, ...extra, stage, answer: `${answer}\n\nPour reprendre : ${q.text}`, quickReplies: q.quickReplies };
    }
    return { ...base, ...extra, stage, answer };
  };

  // 2. Moteur de règles : sujets confidentiels, négociation, demande d'humain.
  const confidential = config.confidentialTopics.find((topic) => topic && normalized.includes(detectIntent(topic).normalized));
  if (confidential) {
    return resume("Cette information n'est pas communiquée par l'assistant. Le vendeur pourra en parler avec vous directement lors d'une visite.", "rules");
  }
  if (intent === "negotiation" || intent === "human") {
    return resume(PREDEFINED[intent]!, "rules", { action: "handoff" });
  }
  if (intent === "book_visit" || intent === "slots") {
    if (config.autonomy !== "ANSWER_QUALIFY_BOOK") {
      return { ...base, stage: "rules", answer: "Le vendeur organise lui-même les visites : je lui transmets votre demande.", action: "handoff" };
    }
    if (config.requireQualificationBeforeVisit) {
      wf.afterQualification = "book_visit";
      return { ...base, stage: "qualification", ...startOrContinueQualification(wf, "Avec plaisir. ") };
    }
    return { ...base, stage: "rules", answer: "Voici les créneaux disponibles :", action: "show_slots" };
  }

  // 3. Réponses prédéfinies.
  const predefined = PREDEFINED[intent];
  if (predefined) return resume(predefined, "predefined");

  // 4. Données structurées du bien.
  const structured = answerFromFacts(intent, facts);
  if (structured) {
    return resume(structured, "structured", { cache: { normalized, dependsOn: INTENT_DEPENDENCIES[intent] ?? [] } });
  }

  // 5. FAQ validée (plein texte).
  const faq = await deps.searchFaq(normalized, raw);
  if (faq && faq.score >= FAQ_THRESHOLD) return resume(faq.answer, "faq");

  // 6. Cache exact de réponses validées.
  const cached = await deps.getCached(normalized);
  if (cached) return resume(cached, "cache");

  // 7. Recherche sémantique sur les connaissances validées.
  const semantic = await deps.semanticSearch(raw);
  if (semantic && semantic.similarity >= SEMANTIC_THRESHOLD) return resume(semantic.answer, "semantic");

  // 8-9. Modèle IA (uniquement si configuré) — reformule à partir des seuls faits connus.
  if (deps.llm) {
    const text = await deps.llm(raw, facts);
    if (text && !/JE_NE_SAIS_PAS/.test(text)) {
      return resume(text, "llm_light", { usedLlm: true });
    }
  }

  // 10. Intervention humaine : question en attente, le vendeur répondra et enrichira la base.
  return resume(
    "Je n'ai pas encore la réponse à cette question. Je la transmets au vendeur : sa réponse vous sera communiquée ici et enrichira la fiche du bien.",
    "human",
    { createPending: true },
  );
}
