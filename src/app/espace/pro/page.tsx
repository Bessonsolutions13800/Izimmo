import { PageHeader } from "@/components/app/AppShell";
import { requireRole } from "@/lib/auth/session";

export default async function ProHome() {
  const user = await requireRole("AGENT", "AGENCY_ADMIN");
  return (
    <>
      <PageHeader title="IZIMMO PRO" subtitle={`Bienvenue ${user.firstName}.`} />
      <div className="panel max-w-2xl p-6">
        <p>Votre compte professionnel est créé. Les outils PRO (mandats, CRM, portefeuille acheteurs, matching global, collaboration inter-agences) sont développés dans le lot 4 de la feuille de route.</p>
        <p className="mt-3 text-[var(--color-ardoise)]">L'accès aux contacts privés sera ouvert après vérification de votre carte professionnelle, de votre SIRET et de votre assurance.</p>
      </div>
    </>
  );
}
