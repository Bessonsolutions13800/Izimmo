import { answerQuestion, dismissQuestion } from "@/app/actions/seller";
import { ActionForm } from "./ActionForm";
import { formatDate } from "@/lib/format";

export function PendingQuestionItem({ id, question, createdAt, context }: { id: string; question: string; createdAt: Date; context?: string }) {
  return (
    <li className="panel p-5">
      <p className="text-sm text-[var(--color-ardoise)]">{context ? `${context}, ` : ""}reçue le {formatDate(createdAt)}</p>
      <p className="mt-1 text-lg font-semibold">« {question} »</p>
      <ActionForm action={answerQuestion.bind(null, id)} className="mt-4 grid gap-3" submitLabel="Enregistrer la réponse"
        secondary={<button formAction={dismissQuestion.bind(null, id)} className="btn btn-ghost">Ignorer</button>}>
        <label className="field"><span className="sr-only">Votre réponse</span><textarea className="input !min-h-24" name="answer" placeholder="Votre réponse" /></label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="isPublic" defaultChecked className="accent-[var(--color-foret)]" />Communicable aux acheteurs</label>
      </ActionForm>
    </li>
  );
}
