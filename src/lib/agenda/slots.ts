/**
 * Calcul des créneaux de visite (pur, testable). Les heures sont en heure de Paris.
 */
export type AvailabilityRule = {
  weekday: number | null;      // 0 = dimanche
  date: Date | null;           // disponibilité ponctuelle ou blocage
  startMinute: number;
  endMinute: number;
  slotMinutes: number;
  bufferMinutes: number;
  isBlocked: boolean;
};
export type BusyRange = { startsAt: Date; endsAt: Date };
export type Slot = { startsAt: Date; endsAt: Date };

const TZ = "Europe/Paris";

/** Décalage (minutes) de Paris par rapport à UTC pour un instant donné. */
function parisOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "shortOffset" }).formatToParts(at);
  const tz = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT+1";
  const m = tz.match(/GMT([+-]\d+)(?::(\d+))?/);
  return m ? parseInt(m[1]) * 60 + Math.sign(parseInt(m[1])) * parseInt(m[2] ?? "0") : 60;
}

/** Date calendaire (Y-M-D) à Paris. */
export function parisDayKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Instant UTC correspondant à « jour (Y-M-D) + minutes » à Paris. */
export function parisTime(dayKey: string, minute: number): Date {
  const [y, mo, d] = dayKey.split("-").map(Number);
  const guess = new Date(Date.UTC(y, mo - 1, d, 0, minute));
  return new Date(guess.getTime() - parisOffsetMinutes(guess) * 60_000);
}

export function computeSlots(rules: AvailabilityRule[], busy: BusyRange[], from: Date, days: number, minNoticeMinutes = 120): Slot[] {
  const slots: Slot[] = [];
  const earliest = from.getTime() + minNoticeMinutes * 60_000;
  for (let i = 0; i < days; i++) {
    const day = new Date(from.getTime() + i * 864e5);
    const key = parisDayKey(day);
    const weekday = new Date(`${key}T12:00:00Z`).getUTCDay();
    const dated = rules.filter((r) => r.date && parisDayKey(r.date) === key);
    if (dated.some((r) => r.isBlocked && r.startMinute === 0 && r.endMinute >= 1439)) continue;
    const windows = [...rules.filter((r) => r.weekday === weekday && !r.date && !r.isBlocked), ...dated.filter((r) => !r.isBlocked)];
    const blocks = dated.filter((r) => r.isBlocked).map((r) => ({ s: parisTime(key, r.startMinute).getTime(), e: parisTime(key, r.endMinute).getTime() }));
    for (const w of windows) {
      for (let m = w.startMinute; m + w.slotMinutes <= w.endMinute; m += w.slotMinutes + w.bufferMinutes) {
        const s = parisTime(key, m), e = parisTime(key, m + w.slotMinutes);
        if (s.getTime() < earliest) continue;
        const pad = w.bufferMinutes * 60_000;
        const clash = busy.some((b) => s.getTime() < b.endsAt.getTime() + pad && e.getTime() + pad > b.startsAt.getTime())
          || blocks.some((b) => s.getTime() < b.e && e.getTime() > b.s);
        if (!clash) slots.push({ startsAt: s, endsAt: e });
      }
    }
  }
  return slots.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}
