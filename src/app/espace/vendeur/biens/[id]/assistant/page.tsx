import { requireRole } from "@/lib/auth/session";
import { getOwnedProperty } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { saveAssistant } from "@/app/actions/seller";
import { ActionForm } from "@/components/app/ActionForm";
import { routingStats } from "@/lib/assistant/service";

const STAGE_LABEL: Record<string, string> = {
  qualification: "Qualification", rules: "Règles", predefined: "Réponses prédéfinies", structured: "Données du bien", faq: "FAQ validée",
  cache: "Cache", semantic: "Recherche sémantique", llm_light: "IA générative légère", llm_advanced: "IA générative avancée", human: "Transmis au vendeur",
};

export default async function AssistantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, id);
  const a = await db.realEstateAssistant.findUniqueOrThrow({ where: { propertyId: id } });
  const stats = await routingStats(id);
  return (
    <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
      <ActionForm action={saveAssistant.bind(null, id)} submitLabel="Enregistrer">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field"><span>Prénom de l'assistant</span><input className="input" name="firstName" defaultValue={a.firstName} maxLength={30} /></label>
          <label className="field"><span>Ton</span>
            <select className="input" name="tone" defaultValue={a.tone}><option value="chaleureux">Chaleureux</option><option value="professionnel">Professionnel</option><option value="concis">Concis</option></select></label>
        </div>
        <label className="field"><span>Message d'accueil</span><textarea className="input" name="welcomeMessage" defaultValue={a.welcomeMessage} maxLength={500} /></label>
        <label className="field"><span>Consignes</span><textarea className="input" name="instructions" defaultValue={a.instructions ?? ""} placeholder="Ce que l'assistant doit savoir ou mettre en avant." /></label>
        <label className="field"><span>Sujets confidentiels</span><input className="input" name="confidentialTopics" defaultValue={a.confidentialTopics.join(", ")} placeholder="motif de la vente, prix d'achat" /><small>L'assistant refusera poliment d'en parler.</small></label>
        <label className="field"><span>Situations à me transmettre</span><input className="input" name="humanHandoffTopics" defaultValue={a.humanHandoffTopics.join(", ")} /></label>
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">Autonomie</legend>
          {([["ANSWER_ONLY", "Répondre aux questions uniquement"], ["ANSWER_AND_QUALIFY", "Répondre et qualifier les acheteurs"], ["ANSWER_QUALIFY_BOOK", "Répondre, qualifier et réserver les visites"]] as const).map(([v, l]) => (
            <label key={v} className="flex items-center gap-3"><input type="radio" name="autonomy" value={v} defaultChecked={a.autonomy === v} className="accent-[var(--color-foret)]" />{l}</label>
          ))}
        </fieldset>
        <label className="flex items-center gap-3"><input type="checkbox" name="requireQualificationBeforeVisit" defaultChecked={a.requireQualificationBeforeVisit} className="h-5 w-5 accent-[var(--color-foret)]" />Qualifier le projet avant de proposer une visite</label>
        <label className="flex items-center gap-3"><input type="checkbox" name="autoConfirmVisits" defaultChecked={a.autoConfirmVisits} className="h-5 w-5 accent-[var(--color-foret)]" />Confirmer automatiquement les visites réservées</label>
        <p className="notice text-sm">Quel que soit le réglage, l'assistant se présente comme un assistant numérique et ne peut ni accepter une offre, ni négocier, ni signer quoi que ce soit.</p>
      </ActionForm>
      <aside>
        <h2 className="text-xl">Comment il a répondu</h2>
        <p className="mt-1 text-sm text-[var(--color-ardoise)]">{stats.total} message{stats.total > 1 ? "s" : ""} traité{stats.total > 1 ? "s" : ""}, {Math.round(stats.rateWithoutLlm * 100)} % sans IA générative.</p>
        <ul className="mt-4 space-y-2">
          {Object.entries(stats.byStage).sort((x, y) => y[1] - x[1]).map(([stage, n]) => (
            <li key={stage}>
              <div className="flex justify-between text-sm"><span>{STAGE_LABEL[stage] ?? stage}</span><span className="tabular-nums">{n}</span></div>
              <div className="mt-1 h-2 rounded-full bg-[var(--color-mineral-2)]"><div className="h-2 rounded-full bg-[var(--color-sauge)]" style={{ width: `${(n / Math.max(1, stats.total)) * 100}%` }} /></div>
            </li>
          ))}
          {!stats.total && <li className="text-sm text-[var(--color-ardoise)]">Aucun message pour l'instant.</li>}
        </ul>
      </aside>
    </div>
  );
}
