"use client";
import { useActionState, type ReactNode } from "react";

type State = { ok?: string; error?: string } | undefined;

/** Formulaire lié à une action serveur, avec retour explicite (succès ou erreur). */
export function ActionForm({ action, children, className, submitLabel, pendingLabel, secondary }: {
  action: (state: State, form: FormData) => Promise<State>;
  children: ReactNode; className?: string; submitLabel?: string; pendingLabel?: string; secondary?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className ?? "grid gap-5"}>
      {children}
      {state?.error && <p role="alert" className="notice notice-error">{state.error}</p>}
      {state?.ok && <p role="status" className="notice notice-ok">{state.ok}</p>}
      {(submitLabel || secondary) && (
        <div className="flex flex-wrap gap-2">
          {submitLabel && <button className="btn btn-primary" disabled={pending}>{pending ? pendingLabel ?? "Enregistrement…" : submitLabel}</button>}
          {secondary}
        </div>
      )}
    </form>
  );
}

export function SubmitButton({ children, className = "btn btn-primary", name, value }: { children: ReactNode; className?: string; name?: string; value?: string }) {
  return <button className={className} name={name} value={value}>{children}</button>;
}
