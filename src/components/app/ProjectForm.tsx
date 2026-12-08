import { saveBuyerProject } from "@/app/actions/public";
import { ActionForm } from "./ActionForm";

type P = { id: string; name: string; budgetMax: number | null; worksBudget: number | null; cities: string[]; types: string[]; minArea: number | null; minBedrooms: number | null; mustHave: string[]; acceptsWorks: boolean; financingStatus: string | null; timeline: string | null } | null;

export function ProjectForm({ project }: { project: P }) {
  return (
    <ActionForm action={saveBuyerProject.bind(null, project?.id ?? null)} submitLabel="Enregistrer et rechercher" className="grid max-w-3xl gap-5">
      <label className="field"><span>Nom du projet</span><input className="input" name="name" defaultValue={project?.name ?? "Mon projet"} /></label>
      <fieldset><legend className="mb-2 text-sm font-semibold">Type de bien</legend><div className="flex flex-wrap gap-4">
        {[["HOUSE", "Maison"], ["VILLA", "Villa"], ["APARTMENT", "Appartement"], ["LOFT", "Loft"]].map(([v, l]) => <label key={v} className="flex items-center gap-2"><input type="checkbox" name="types" value={v} defaultChecked={project ? project.types.includes(v) : v === "HOUSE"} className="accent-[var(--color-foret)]" />{l}</label>)}
      </div></fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field"><span>Budget maximum (€)</span><input className="input" name="budgetMax" inputMode="numeric" defaultValue={project?.budgetMax ?? ""} required /></label>
        <label className="field"><span>Secteurs</span><input className="input" name="cities" defaultValue={project?.cities.join(", ")} placeholder="Istres, Martigues" /><small>Villes séparées par des virgules.</small></label>
        <label className="field"><span>Surface minimale (m²)</span><input className="input" name="minArea" inputMode="numeric" defaultValue={project?.minArea ?? ""} /></label>
        <label className="field"><span>Chambres minimum</span><input className="input" name="minBedrooms" type="number" min={0} defaultValue={project?.minBedrooms ?? ""} /></label>
        <label className="field sm:col-span-2"><span>Critères indispensables</span><input className="input" name="mustHave" defaultValue={project?.mustHave.join(", ")} placeholder="jardin, garage" /></label>
      </div>
      <label className="flex items-center gap-3"><input type="checkbox" name="acceptsWorks" defaultChecked={project?.acceptsWorks ?? true} className="h-5 w-5 accent-[var(--color-foret)]" />J'accepte des travaux pour adapter le bien</label>
      <label className="field"><span>Budget travaux (€)</span><input className="input" name="worksBudget" inputMode="numeric" defaultValue={project?.worksBudget ?? ""} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field"><span>Financement</span><select className="input" name="financingStatus" defaultValue={project?.financingStatus ?? ""}><option value="">Non précisé</option><option value="cash">Comptant</option><option value="loan_approved">Accord de principe</option><option value="loan_in_progress">En cours</option><option value="not_started">Pas commencé</option></select></label>
        <label className="field"><span>Délai</span><select className="input" name="timeline" defaultValue={project?.timeline ?? ""}><option value="">Non précisé</option><option value="asap">Dès que possible</option><option value="3_months">Sous 3 mois</option><option value="6_months">Sous 6 mois</option><option value="later">Plus tard</option></select></label>
      </div>
      <p className="text-sm text-[var(--color-ardoise)]">Seul votre projet immobilier est pris en compte dans le calcul de compatibilité, jamais votre profil personnel.</p>
    </ActionForm>
  );
}
