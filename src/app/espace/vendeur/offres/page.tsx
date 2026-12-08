import { PageHeader, EmptyState } from "@/components/app/AppShell";
import { StatusChip } from "@/components/app/StatusChip";
import { ActionForm } from "@/components/app/ActionForm";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate, formatEur } from "@/lib/format";
import { respondToOffer } from "@/app/actions/seller";

export default async function OffersPage() {
  const user = await requireRole("SELLER");
  const offers = await db.purchaseOffer.findMany({ where: { property: { ownerId: user.id } }, include: { property: { include: { address: true } }, buyer: true }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHeader title="Offres" subtitle="Les offres écrites déposées par les acheteurs. Vous seul décidez de la suite." />
      {!offers.length ? <EmptyState title="Aucune offre reçue pour l'instant." /> : (
        <ul className="grid gap-4">
          {offers.map((o) => (
            <li key={o.id} className="panel grid gap-5 p-5 lg:grid-cols-[1fr_1.1fr]">
              <div>
                <div className="flex items-center gap-3"><p className="font-[family-name:var(--font-display)] text-3xl text-[var(--color-foret)]">{formatEur(o.amount)}</p><StatusChip status={o.status} /></div>
                <p className="mt-1">{o.buyer.firstName} {o.buyer.lastName.charAt(0)}. pour le bien à {o.property.address?.city}, soit {Math.round((o.amount / (o.property.askingPrice ?? o.amount)) * 100)} % du prix demandé</p>
                <p className="mt-2 text-sm text-[var(--color-ardoise)]">Financement déclaré : {o.financing}. {o.conditions ? `Conditions : ${o.conditions}. ` : ""}Reçue le {formatDate(o.createdAt)}{o.validUntil ? `, valable jusqu'au ${formatDate(o.validUntil)}` : ""}.</p>
                {o.counterAmount && <p className="mt-2 text-sm">Votre contre-proposition : {formatEur(o.counterAmount)}</p>}
              </div>
              {["SUBMITTED", "SEEN"].includes(o.status) ? (
                <ActionForm action={respondToOffer.bind(null, o.id)} submitLabel="Envoyer ma réponse" className="grid gap-3">
                  <fieldset className="grid gap-2">
                    <legend className="mb-1 text-sm font-semibold">Votre réponse</legend>
                    <label className="flex items-center gap-2"><input type="radio" name="decision" value="accept" className="accent-[var(--color-foret)]" />Accepter l'offre</label>
                    <label className="flex items-center gap-2"><input type="radio" name="decision" value="counter" className="accent-[var(--color-foret)]" />Faire une contre-proposition</label>
                    <label className="flex items-center gap-2"><input type="radio" name="decision" value="decline" className="accent-[var(--color-foret)]" />Refuser</label>
                  </fieldset>
                  <label className="field"><span>Montant de la contre-proposition</span><input className="input" name="counterAmount" inputMode="numeric" /></label>
                  <p className="text-xs text-[var(--color-ardoise)]">L'acceptation n'engage la vente qu'à la signature de l'avant-contrat chez le notaire.</p>
                </ActionForm>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
