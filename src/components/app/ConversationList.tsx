import { db } from "@/lib/db";
import { formatDateTime, formatEur } from "@/lib/format";
import { FINANCING_LABEL, TIMELINE_LABEL } from "@/lib/assistant/qualification";
import { EmptyState } from "./AppShell";

const STAGE: Record<string, string> = { structured: "données du bien", faq: "FAQ validée", predefined: "réponse prédéfinie", rules: "règle", qualification: "qualification", cache: "cache", semantic: "recherche sémantique", human: "transmis au vendeur", llm_light: "IA générative" };

export async function ConversationList({ propertyIds }: { propertyIds: string[] }) {
  const conversations = await db.conversation.findMany({
    where: { propertyId: { in: propertyIds } },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 60 }, qualification: true, property: { include: { address: true } } },
    orderBy: { updatedAt: "desc" }, take: 30,
  });
  if (!conversations.length) return <EmptyState title="Aucune conversation pour l'instant.">Les échanges entre les acheteurs et votre assistant apparaîtront ici.</EmptyState>;
  return (
    <ul className="grid gap-6">
      {conversations.map((c) => {
        const q = c.qualification;
        return (
          <li key={c.id} className="panel grid gap-6 p-5 lg:grid-cols-[1.6fr_1fr]">
            <details>
              <summary className="cursor-pointer list-none">
                <p className="font-semibold">{q?.displayName ?? "Visiteur anonyme"} <span className="font-normal text-[var(--color-ardoise)]">sur {c.property.address?.city}</span></p>
                <p className="text-sm text-[var(--color-ardoise)]">{c.messages.length} messages, dernier échange {formatDateTime(c.updatedAt)}. Afficher la conversation.</p>
              </summary>
              <ol className="mt-4 grid gap-2">
                {c.messages.map((m) => (
                  <li key={m.id} className={`max-w-[85%] ${m.author === "visitor" ? "" : "justify-self-end text-right"}`}>
                    <p className={`inline-block whitespace-pre-line rounded-2xl px-3 py-2 text-[.92rem] ${m.author === "visitor" ? "bg-[var(--color-mineral-2)]" : m.author === "seller" ? "bg-[var(--color-sauge-2)]" : "bg-[var(--color-foret)] text-[var(--color-papier)]"}`}>{m.body}</p>
                    {m.routeStage && m.author === "assistant" && <p className="text-xs text-[var(--color-ardoise)]">{STAGE[m.routeStage] ?? m.routeStage}</p>}
                  </li>
                ))}
              </ol>
            </details>
            <dl className="grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-1 text-sm">
              <dt className="text-[var(--color-ardoise)]">Score projet</dt><dd className="font-semibold">{q?.score ?? "—"}</dd>
              <dt className="text-[var(--color-ardoise)]">Budget déclaré</dt><dd>{formatEur(q?.budget)}</dd>
              <dt className="text-[var(--color-ardoise)]">Financement</dt><dd>{q?.financingStatus ? FINANCING_LABEL[q.financingStatus] : "—"}</dd>
              <dt className="text-[var(--color-ardoise)]">Délai</dt><dd>{q?.timeline ? TIMELINE_LABEL[q.timeline] : "—"}</dd>
              <dt className="text-[var(--color-ardoise)]">Vente préalable</dt><dd>{q?.needsToSell == null ? "—" : q.needsToSell ? "Oui" : "Non"}</dd>
              <dt className="text-[var(--color-ardoise)]">Contact</dt><dd>{q?.email ?? "Non communiqué"}</dd>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
