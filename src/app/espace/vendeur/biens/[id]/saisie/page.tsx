import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { getOwnedProperty } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { saveWizardStep, addPhoto, removePhoto, toggleDocument } from "@/app/actions/seller";
import { ActionForm } from "@/components/app/ActionForm";
import { REQUIRED_DOCS } from "@/lib/property/queries";
import { formatEur } from "@/lib/format";

const STEPS = ["Type et adresse", "Surfaces et pièces", "Énergie et charges", "Équipements et travaux", "Photos et documents", "Prix et disponibilités"];

function Num({ name, label, value, suffix, hint }: { name: string; label: string; value: number | null; suffix?: string; hint?: string }) {
  return (
    <label className="field"><span>{label}{suffix && <span className="font-normal text-[var(--color-ardoise)]"> ({suffix})</span>}</span>
      <input className="input" name={name} inputMode="decimal" defaultValue={value ?? ""} />{hint && <small>{hint}</small>}</label>
  );
}
function Bool({ name, label, value }: { name: string; label: string; value: boolean | null }) {
  return (
    <label className="flex items-center gap-3 rounded-xl border border-[var(--color-mineral)] bg-white px-4 py-3">
      <input type="hidden" name={`${name}__present`} value="1" />
      <input type="checkbox" name={name} defaultChecked={!!value} className="h-5 w-5 accent-[var(--color-foret)]" /><span>{label}</span>
    </label>
  );
}
function Select({ name, label, value, options }: { name: string; label: string; value: string | null; options: [string, string][] }) {
  return (
    <label className="field"><span>{label}</span>
      <select className="input" name={name} defaultValue={value ?? ""}><option value="">Non renseigné</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  );
}
const ENERGY: [string, string][] = ["A", "B", "C", "D", "E", "F", "G"].map((c) => [c, c] as [string, string]).concat([["NC", "Non soumis ou en cours"]]);

export default async function WizardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ etape?: string }> }) {
  const { id } = await params;
  const step = Math.min(6, Math.max(1, parseInt((await searchParams).etape ?? "1", 10) || 1));
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, id);
  const action = saveWizardStep.bind(null, id, step);
  const [media, docs, valuation] = await Promise.all([
    db.propertyMedia.findMany({ where: { propertyId: id }, orderBy: { position: "asc" } }),
    db.propertyDocument.findMany({ where: { propertyId: id } }),
    db.propertyValuation.findFirst({ where: { propertyId: id }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      <ol className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Étapes de saisie">
        {STEPS.map((s, i) => (
          <li key={s}>
            <Link href={`?etape=${i + 1}`} aria-current={step === i + 1 ? "step" : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm ${step === i + 1 ? "bg-[var(--color-mineral-2)] font-semibold" : ""}`}>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs ${i + 1 < p.wizardStep || p.status !== "DRAFT" ? "bg-[var(--color-foret)] text-[var(--color-papier)]" : "border border-[var(--color-mineral)]"}`}>{i + 1}</span>
              {s}
            </Link>
          </li>
        ))}
      </ol>

      <section>
        <h2 className="mb-6 text-2xl">{STEPS[step - 1]}</h2>
        {step === 5 ? (
          <div className="grid gap-10">
            <div>
              <h3 className="mb-3 text-lg">Photos</h3>
              {media.length > 0 && (
                <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {media.map((m) => (
                    <li key={m.id} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.url} alt={m.alt ?? ""} className="aspect-[4/3] w-full rounded-[var(--radius-photo)] object-cover" />
                      {m.isGenerated && <span className="chip chip-alerte absolute left-2 top-2">Image modifiée</span>}
                      <form action={removePhoto.bind(null, id, m.id)}><button className="mt-1 text-sm text-[var(--color-erreur)] underline">Retirer</button></form>
                    </li>
                  ))}
                </ul>
              )}
              <ActionForm action={addPhoto.bind(null, id)} submitLabel="Ajouter la photo" className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                <label className="field"><span>Adresse de l'image</span><input className="input" name="url" placeholder="https://…" /><small>L'envoi direct de fichiers arrive avec le stockage S3 (lot suivant).</small></label>
                <label className="field"><span>Description courte</span><input className="input" name="alt" placeholder="Séjour exposé sud" /></label>
                <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="isGenerated" className="accent-[var(--color-foret)]" />Cette image a été retouchée ou générée (elle sera signalée aux acheteurs)</label>
              </ActionForm>
            </div>
            <div>
              <h3 className="mb-3 text-lg">Documents et diagnostics</h3>
              <p className="mb-3 text-sm text-[var(--color-ardoise)]">Cochez les documents dont vous disposez. Ils restent privés et ne sont jamais publiés.</p>
              <ul className="grid gap-2">
                {REQUIRED_DOCS.map(([kind, label]) => {
                  const has = docs.some((d) => d.kind === kind);
                  return (
                    <li key={kind}>
                      <form action={toggleDocument.bind(null, id, kind, label)} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-mineral)] bg-white px-4 py-3">
                        <span>{label}</span>
                        <button className={`btn btn-sm ${has ? "btn-primary" : "btn-ghost"}`} aria-pressed={has}>{has ? "Disponible" : "Marquer disponible"}</button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="flex gap-2"><Link href="?etape=4" className="btn btn-ghost">Retour</Link><Link href="?etape=6" className="btn btn-primary">Continuer</Link></div>
          </div>
        ) : (
          <ActionForm action={action} className="grid gap-5">
            {step === 1 && (
              <>
                <Select name="type" label="Type de bien" value={p.type} options={[["HOUSE", "Maison"], ["APARTMENT", "Appartement"], ["VILLA", "Villa"], ["LOFT", "Loft"], ["LAND", "Terrain"], ["OTHER", "Autre"]]} />
                <label className="field"><span>Adresse</span><input className="input" name="street" defaultValue={p.address?.street ?? ""} autoComplete="street-address" /><small>Jamais publiée : seule la ville et le secteur apparaissent sur l'annonce.</small></label>
                <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                  <label className="field"><span>Code postal</span><input className="input" name="postalCode" inputMode="numeric" maxLength={5} defaultValue={p.address?.postalCode ?? ""} required /></label>
                  <label className="field"><span>Ville</span><input className="input" name="city" defaultValue={p.address?.city ?? ""} required /></label>
                </div>
                <label className="field"><span>Quartier ou secteur affiché</span><input className="input" name="publicArea" defaultValue={p.address?.publicArea ?? ""} placeholder="Centre, bord de mer…" /></label>
              </>
            )}
            {step === 2 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Num name="livingArea" label="Surface habitable" suffix="m²" value={p.livingArea} hint="Surface loi Carrez en copropriété." />
                <Num name="landArea" label="Surface du terrain" suffix="m²" value={p.landArea} />
                <Num name="rooms" label="Nombre de pièces" value={p.rooms} />
                <Num name="bedrooms" label="Chambres" value={p.bedrooms} />
                <Num name="bathrooms" label="Salles d'eau ou de bain" value={p.bathrooms} />
                <Num name="yearBuilt" label="Année de construction" value={p.yearBuilt} />
                <Select name="condition" label="État général" value={p.condition} options={[["NEW", "Neuf"], ["EXCELLENT", "Excellent état"], ["GOOD", "Bon état"], ["TO_REFRESH", "À rafraîchir"], ["TO_RENOVATE", "À rénover"]]} />
              </div>
            )}
            {step === 3 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="field sm:col-span-2"><span>Chauffage</span><input className="input" name="heating" defaultValue={p.heating ?? ""} placeholder="Pompe à chaleur, gaz, électrique…" /></label>
                <Select name="energyClass" label="Classe énergie (DPE)" value={p.energyClass} options={ENERGY} />
                <Select name="ghgClass" label="Classe climat (GES)" value={p.ghgClass} options={ENERGY} />
                <Num name="energyCostMin" label="Dépenses d'énergie, minimum" suffix="€/an" value={p.energyCostMin} />
                <Num name="energyCostMax" label="Dépenses d'énergie, maximum" suffix="€/an" value={p.energyCostMax} />
                <Num name="propertyTax" label="Taxe foncière" suffix="€/an" value={p.propertyTax} />
                <Num name="monthlyCharges" label="Charges de copropriété" suffix="€/mois" value={p.monthlyCharges} />
                <div className="sm:col-span-2"><Bool name="isCondo" label="Le bien est en copropriété" value={p.isCondo} /></div>
                <Num name="condoLots" label="Nombre de lots" value={p.condoLots} />
                <div className="self-end"><Bool name="condoProceedings" label="Procédure en cours contre le syndicat" value={p.condoProceedings} /></div>
              </div>
            )}
            {step === 4 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Bool name="hasGarage" label="Garage" value={p.hasGarage} />
                <Bool name="hasGarden" label="Jardin" value={p.hasGarden} />
                <Bool name="hasPool" label="Piscine" value={p.hasPool} />
                <Bool name="hasFiber" label="Fibre installée" value={p.hasFiber} />
                <label className="field"><span>Stationnement</span><input className="input" name="parking" defaultValue={p.parking ?? ""} /></label>
                <label className="field"><span>Exposition</span><input className="input" name="orientation" defaultValue={p.orientation ?? ""} placeholder="Sud, traversant…" /></label>
                <label className="field sm:col-span-2"><span>Équipements</span><textarea className="input" name="equipment" defaultValue={p.equipment.join(", ")} placeholder="Cuisine équipée, climatisation, cellier…" /><small>Séparez-les par des virgules.</small></label>
                <label className="field"><span>Travaux réalisés</span><textarea className="input" name="worksDone" defaultValue={p.worksDone ?? ""} /></label>
                <label className="field"><span>Travaux à prévoir</span><textarea className="input" name="worksNeeded" defaultValue={p.worksNeeded ?? ""} /></label>
              </div>
            )}
            {step === 6 && (
              <>
                {valuation && valuation.median > 0 && (
                  <p className="notice">Estimation indicative : {formatEur(valuation.low)} à {formatEur(valuation.high)}. Le prix reste votre choix.</p>
                )}
                <Num name="askingPrice" label="Prix de vente souhaité" suffix="€" value={p.askingPrice} />
                <p className="text-sm text-[var(--color-ardoise)]">Vos créneaux de visite se règlent dans l'onglet Disponibilités.</p>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {step > 1 && <Link href={`?etape=${step - 1}`} className="btn btn-ghost">Retour</Link>}
              <button name="intent" value="save" className="btn btn-ghost">Enregistrer le brouillon</button>
              <button name="intent" value="next" className="btn btn-primary">{step === 6 ? "Terminer" : "Continuer"}</button>
            </div>
          </ActionForm>
        )}
      </section>
    </div>
  );
}
