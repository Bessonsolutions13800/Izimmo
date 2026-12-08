import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDateTime, formatEur } from "@/lib/format";
import { setVisitStatus, refreshPreparation, saveVisitNotes } from "@/app/actions/seller";
import { ActionForm } from "@/components/app/ActionForm";
import { StatusChip } from "@/components/app/StatusChip";
import type { VisitPreparationContent } from "@/lib/agenda/preparation";
import { nowMs } from "@/lib/time";

function List({ title, items, empty }: { title: string; items: string[]; empty?: string }) {
  return (
    <section><h3 className="mb-2 text-lg">{title}</h3>{items.length ? <ul className="list-disc space-y-1 pl-5">{items.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="text-[var(--color-ardoise)]">{empty ?? "Rien à signaler."}</p>}</section>
  );
}


export default async function VisitPage({ params }: { params: Promise<{ visitId: string }> }) {
  const { visitId } = await params;
  const user = await requireRole("SELLER");
  const visit = await db.visit.findUnique({ where: { id: visitId }, include: { preparation: true, feedback: true, property: { include: { address: true } } } });
  if (!visit || visit.property.ownerId !== user.id) notFound();
  const prep = visit.preparation?.content as unknown as VisitPreparationContent | undefined;
  const isFuture = visit.startsAt.getTime() > nowMs();
  return (
    <>
      <Link href="/espace/vendeur/visites" className="text-sm text-[var(--color-ardoise)] hover:underline">Visites</Link>
      <div className="mt-1 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-m">Visite de {visit.buyerName}</h1>
          <p className="mt-1 text-[var(--color-ardoise)]">{formatDateTime(visit.startsAt)}, {visit.property.address?.city}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip status={visit.status} />
          {visit.status === "REQUESTED" && <form action={setVisitStatus.bind(null, visit.id, "CONFIRMED")}><button className="btn btn-sm btn-primary">Confirmer la visite</button></form>}
          {["REQUESTED", "CONFIRMED"].includes(visit.status) && isFuture && <form action={setVisitStatus.bind(null, visit.id, "CANCELLED")}><button className="btn btn-sm btn-ghost">Annuler</button></form>}
          {visit.status === "CONFIRMED" && !isFuture && <>
            <form action={setVisitStatus.bind(null, visit.id, "DONE")}><button className="btn btn-sm btn-primary">Visite effectuée</button></form>
            <form action={setVisitStatus.bind(null, visit.id, "NO_SHOW")}><button className="btn btn-sm btn-ghost">Non honorée</button></form></>}
        </div>
      </div>

      {prep ? (
        <article className="panel grid gap-8 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-2xl">Fiche de préparation</h2>
            <form action={refreshPreparation.bind(null, visit.id)}><button className="btn btn-sm btn-ghost">Mettre à jour</button></form>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <div><dt className="text-sm text-[var(--color-ardoise)]">Score de compatibilité</dt><dd className="font-[family-name:var(--font-display)] text-3xl text-[var(--color-foret)]">{prep.score ?? "—"}</dd></div>
            <div><dt className="text-sm text-[var(--color-ardoise)]">Budget déclaré</dt><dd className="font-semibold">{formatEur(prep.budget)}</dd><dd className="text-sm text-[var(--color-ardoise)]">{prep.budgetVsPrice}</dd></div>
            <div><dt className="text-sm text-[var(--color-ardoise)]">Financement</dt><dd className="font-semibold">{prep.financing ?? "—"}</dd></div>
            <div><dt className="text-sm text-[var(--color-ardoise)]">Délai</dt><dd className="font-semibold">{prep.timeline ?? "—"}</dd></div>
            <div className="col-span-2"><dt className="text-sm text-[var(--color-ardoise)]">Contact</dt><dd>{prep.buyer.email}{prep.buyer.phone ? `, ${prep.buyer.phone}` : ""}</dd></div>
          </dl>
          <p className="text-sm text-[var(--color-ardoise)]">{prep.declarativeNotice}</p>
          <div className="grid gap-8 md:grid-cols-2">
            <List title="Points forts" items={prep.strengths} />
            <List title="Points de vigilance" items={prep.blockers} />
            <List title="Transformations possibles" items={prep.transformations} empty="Aucune transformation étudiée." />
            <List title="Documents à préparer" items={prep.documentsToPrepare} />
          </div>
          <section>
            <h3 className="mb-2 text-lg">Questions posées à l'assistant</h3>
            {prep.questionsAsked.length ? (
              <ul className="divide-y divide-[var(--color-mineral-2)]">{prep.questionsAsked.map((q, i) => <li key={i} className="py-2"><p className="font-semibold">{q.question}</p><p className="text-[var(--color-ardoise)]">{q.stage === "human" ? "Sans réponse : à préparer." : q.answer}</p></li>)}</ul>
            ) : <p className="text-[var(--color-ardoise)]">Aucune question posée.</p>}
          </section>
          <List title="Recommandations" items={prep.recommendations} />
        </article>
      ) : <p className="notice">La fiche de préparation n'a pas encore été générée.</p>}

      <section className="mt-10 max-w-2xl">
        <h2 className="mb-3 text-xl">Compte rendu</h2>
        <ActionForm action={saveVisitNotes.bind(null, visit.id)} submitLabel="Enregistrer">
          <textarea className="input" name="notes" defaultValue={visit.notes ?? ""} placeholder="Impressions, questions posées sur place, suite envisagée…" aria-label="Compte rendu de visite" />
        </ActionForm>
        {visit.feedback && <p className="notice mt-4">Retour de l'acheteur : intérêt {visit.feedback.interest}/5. {visit.feedback.positives}</p>}
      </section>
    </>
  );
}
