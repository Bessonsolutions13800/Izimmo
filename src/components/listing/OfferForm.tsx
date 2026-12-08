"use client";
import { useActionState } from "react";

type S = { ok?: string; error?: string } | undefined;
export function OfferForm({ action, askingPrice }: { action: (s: S, f: FormData) => Promise<S>; askingPrice: number | null }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  if (state?.ok) return <p role="status" className="notice notice-ok">{state.ok}</p>;
  return (
    <form action={formAction} className="grid gap-4">
      <label className="field"><span>Montant proposé (€)</span><input className="input" name="amount" inputMode="numeric" defaultValue={askingPrice ?? ""} required /></label>
      <label className="field"><span>Financement</span><select className="input" name="financing"><option>Prêt avec accord de principe</option><option>Prêt en cours de montage</option><option>Comptant</option></select></label>
      <label className="field"><span>Conditions particulières</span><textarea className="input !min-h-20" name="conditions" placeholder="Obtention du prêt, date de disponibilité…" /></label>
      <label className="field"><span>Durée de validité (jours)</span><input className="input" name="validDays" type="number" min={1} max={30} defaultValue={10} /></label>
      <label className="flex gap-3 text-sm"><input type="checkbox" name="ack" className="mt-1 accent-[var(--color-foret)]" /><span>Je comprends que cette offre est transmise au vendeur et que la vente ne sera conclue qu'à la signature d'un avant-contrat, assortie du délai de rétractation légal.</span></label>
      {state?.error && <p role="alert" className="notice notice-error">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Envoi…" : "Transmettre mon offre"}</button>
    </form>
  );
}
