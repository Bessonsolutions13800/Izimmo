import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { getOwnedProperty } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { addAvailability, removeAvailability } from "@/app/actions/seller";
import { ActionForm } from "@/components/app/ActionForm";
import { getAvailableSlots } from "@/lib/agenda/service";
import { formatDate, formatDateTime } from "@/lib/format";
import { nowMs } from "@/lib/time";
import { StatusChip } from "@/components/app/StatusChip";

const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")} h ${String(m % 60).padStart(2, "0")}`;

export default async function AgendaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, id);
  const [rules, visits, slots] = await Promise.all([
    db.availability.findMany({ where: { propertyId: id }, orderBy: [{ isBlocked: "asc" }, { weekday: "asc" }, { date: "asc" }] }),
    db.visit.findMany({ where: { propertyId: id, startsAt: { gte: new Date(nowMs() - 30 * 864e5) } }, orderBy: { startsAt: "asc" } }),
    getAvailableSlots(id, 14),
  ]);
  return (
    <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
      <div className="grid gap-10">
        <section>
          <h2 className="mb-4 text-2xl">Vos disponibilités</h2>
          <ul className="divide-y divide-[var(--color-mineral-2)] border-y border-[var(--color-mineral-2)]">
            {rules.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <span>
                  {r.isBlocked ? <span className="chip chip-erreur mr-2">Bloqué</span> : null}
                  {r.weekday != null ? `Chaque ${DAYS[r.weekday].toLowerCase()}` : `Le ${formatDate(r.date!)}`}, de {hm(r.startMinute)} à {hm(r.endMinute)}
                  {!r.isBlocked && <span className="text-sm text-[var(--color-ardoise)]"> (visites de {r.slotMinutes} min, {r.bufferMinutes} min entre deux)</span>}
                </span>
                <form action={removeAvailability.bind(null, id, r.id)}><button className="text-sm underline">Supprimer</button></form>
              </li>
            ))}
            {!rules.length && <li className="py-4 text-[var(--color-ardoise)]">Ajoutez au moins une plage pour que les acheteurs puissent réserver.</li>}
          </ul>
        </section>
        <section>
          <h2 className="mb-4 text-xl">Ajouter une plage</h2>
          <ActionForm action={addAvailability.bind(null, id)} submitLabel="Ajouter" className="grid gap-4 sm:grid-cols-2">
            <label className="field sm:col-span-2"><span>Type</span>
              <select className="input" name="mode" defaultValue="weekly"><option value="weekly">Chaque semaine</option><option value="date">Une date précise</option><option value="block">Bloquer une période</option></select></label>
            <label className="field"><span>Jour de la semaine</span><select className="input" name="weekday" defaultValue="6">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select><small>Pour une plage hebdomadaire.</small></label>
            <label className="field"><span>Date</span><input className="input" type="date" name="date" /><small>Pour une date précise ou un blocage.</small></label>
            <label className="field"><span>De</span><input className="input" type="time" name="start" defaultValue="10:00" required /></label>
            <label className="field"><span>À</span><input className="input" type="time" name="end" defaultValue="12:00" required /></label>
            <label className="field"><span>Durée d'une visite (min)</span><input className="input" type="number" name="slotMinutes" defaultValue={45} min={15} max={180} /></label>
            <label className="field"><span>Battement entre visites (min)</span><input className="input" type="number" name="bufferMinutes" defaultValue={15} min={0} max={120} /></label>
          </ActionForm>
        </section>
      </div>
      <aside className="grid content-start gap-10">
        <section>
          <h2 className="mb-3 text-xl">Visites</h2>
          <ul className="grid gap-2">
            {visits.map((v) => (
              <li key={v.id}><Link href={`/espace/vendeur/visites/${v.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-mineral)] bg-white px-4 py-3 hover:border-[var(--color-sauge)]">
                <span><span className="font-semibold">{v.buyerName}</span><br /><span className="text-sm text-[var(--color-ardoise)]">{formatDateTime(v.startsAt)}</span></span><StatusChip status={v.status} /></Link></li>
            ))}
            {!visits.length && <li className="text-[var(--color-ardoise)]">Aucune visite pour l'instant.</li>}
          </ul>
        </section>
        <section>
          <h2 className="mb-3 text-xl">Créneaux proposés aux acheteurs</h2>
          <p className="mb-3 text-sm text-[var(--color-ardoise)]">Sur les 14 prochains jours, réservations existantes déduites.</p>
          <ul className="flex flex-wrap gap-2">{slots.slice(0, 16).map((s) => <li key={s.startsAt.toISOString()} className="chip chip-mineral">{formatDateTime(s.startsAt)}</li>)}</ul>
          {!slots.length && <p className="text-[var(--color-ardoise)]">Aucun créneau disponible.</p>}
        </section>
      </aside>
    </div>
  );
}
