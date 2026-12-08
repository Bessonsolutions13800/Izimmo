import { requireRole } from "@/lib/auth/session";
import { getOwnedProperty } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { addKnowledge, archiveKnowledge, revalidateKnowledge } from "@/app/actions/seller";
import { ActionForm } from "@/components/app/ActionForm";
import { PendingQuestionItem } from "@/components/app/PendingQuestionItem";
import { formatDate } from "@/lib/format";

export default async function KnowledgePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, id);
  const kb = await db.knowledgeBase.findUnique({
    where: { propertyId: id },
    include: { entries: { where: { status: { not: "ARCHIVED" } }, orderBy: { updatedAt: "desc" } }, pending: { where: { status: "OPEN" }, orderBy: { createdAt: "desc" } } },
  });
  if (!kb) return null;
  return (
    <div className="grid gap-12">
      <section>
        <h2 className="text-2xl">Questions en attente</h2>
        <p className="mt-1 mb-4 text-[var(--color-ardoise)]">Votre réponse est enregistrée comme connaissance validée et réutilisée sans IA générative.</p>
        {kb.pending.length ? <ul className="grid gap-4">{kb.pending.map((q) => <PendingQuestionItem key={q.id} id={q.id} question={q.question} createdAt={q.createdAt} />)}</ul>
          : <p className="panel-quiet p-5 text-[var(--color-ardoise)]">Aucune question en attente.</p>}
      </section>
      <section className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h2 className="mb-4 text-2xl">Connaissances du bien</h2>
          <ul className="divide-y divide-[var(--color-mineral-2)] border-y border-[var(--color-mineral-2)]">
            {kb.entries.map((e) => (
              <li key={e.id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="font-semibold">{e.question}</p>
                  <div className="flex gap-2">
                    {e.status === "EXPIRED" && <span className="chip chip-alerte">À revalider</span>}
                    {!e.isPublic && <span className="chip chip-mineral">Privée</span>}
                  </div>
                </div>
                <p className="mt-1">{e.answer}</p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-[var(--color-ardoise)]">
                  <span>Version {e.version}{e.validatedAt ? `, validée le ${formatDate(e.validatedAt)}` : ""}</span>
                  {e.status === "EXPIRED" && <form action={revalidateKnowledge.bind(null, id, e.id)}><button className="underline">Toujours exacte</button></form>}
                  <form action={archiveKnowledge.bind(null, id, e.id)}><button className="underline">Archiver</button></form>
                </div>
              </li>
            ))}
            {!kb.entries.length && <li className="py-4 text-[var(--color-ardoise)]">Ajoutez les informations que les acheteurs demandent souvent : voisinage, écoles, commerces, travaux…</li>}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-xl">Ajouter une connaissance</h2>
          <ActionForm action={addKnowledge.bind(null, id)} submitLabel="Ajouter">
            <label className="field"><span>Question</span><input className="input" name="question" placeholder="Le quartier est-il calme ?" /></label>
            <label className="field"><span>Réponse</span><textarea className="input" name="answer" /></label>
            <label className="flex items-center gap-3"><input type="checkbox" name="isPublic" defaultChecked className="h-5 w-5 accent-[var(--color-foret)]" />Communicable aux acheteurs</label>
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
