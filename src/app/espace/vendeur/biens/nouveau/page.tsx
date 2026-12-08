import { PageHeader } from "@/components/app/AppShell";
import { createDraftProperty } from "@/app/actions/seller";
import { requireRole } from "@/lib/auth/session";

export default async function NewPropertyPage() {
  const user = await requireRole("SELLER");
  return (
    <>
      <PageHeader title={`Bienvenue ${user.firstName}`} subtitle="Votre essai de 14 jours a commencé." />
      <div className="panel max-w-2xl p-6 sm:p-8">
        <h2 className="text-2xl">Décrivons votre bien</h2>
        <p className="mt-3">Six étapes courtes : adresse, surfaces, énergie, équipements, photos et prix. Chaque étape est enregistrée en brouillon, vous pouvez vous arrêter à tout moment.</p>
        <p className="mt-3 text-[var(--color-ardoise)]">À la fin, IZIMMO vous propose une estimation indicative et un texte d'annonce que vous validez avant publication.</p>
        <form action={createDraftProperty} className="mt-6"><button className="btn btn-primary">Commencer la saisie</button></form>
      </div>
    </>
  );
}
