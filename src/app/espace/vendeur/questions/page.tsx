import { PageHeader } from "@/components/app/AppShell";
import { PendingQuestionItem } from "@/components/app/PendingQuestionItem";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function QuestionsPage() {
  const user = await requireRole("SELLER");
  const pending = await db.pendingQuestion.findMany({
    where: { status: "OPEN", knowledgeBase: { property: { ownerId: user.id } } },
    include: { knowledgeBase: { include: { property: { include: { address: true } } } } }, orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <PageHeader title="Questions des acheteurs" subtitle="Ce que votre assistant ne savait pas encore. Chaque réponse enrichit la fiche du bien." />
      {pending.length ? <ul className="grid gap-4">{pending.map((q) => <PendingQuestionItem key={q.id} id={q.id} question={q.question} createdAt={q.createdAt} context={q.knowledgeBase.property?.address?.city ?? undefined} />)}</ul>
        : <p className="panel-quiet p-6 text-[var(--color-ardoise)]">Aucune question en attente. Votre assistant a répondu à tout.</p>}
    </>
  );
}
