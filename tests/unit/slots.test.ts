import { describe, expect, it } from "vitest";
import { computeSlots, parisTime } from "@/lib/agenda/slots";

const rule = { weekday: null as number | null, date: null as Date | null, startMinute: 600, endMinute: 720, slotMinutes: 45, bufferMinutes: 15, isBlocked: false };

describe("créneaux", () => {
  const monday = new Date("2027-03-01T06:00:00Z"); // lundi
  it("découpe une plage récurrente avec tampon", () => {
    const slots = computeSlots([{ ...rule, weekday: 1 }], [], monday, 1, 0);
    expect(slots.map((s) => s.startsAt.toISOString())).toEqual(["2027-03-01T09:00:00.000Z", "2027-03-01T10:00:00.000Z"]);
  });
  it("gère l'heure d'été", () => {
    expect(parisTime("2027-07-05", 600).toISOString()).toBe("2027-07-05T08:00:00.000Z");
  });
  it("exclut les créneaux occupés (tampon inclus)", () => {
    const busy = [{ startsAt: new Date("2027-03-01T09:00:00Z"), endsAt: new Date("2027-03-01T09:45:00Z") }];
    const slots = computeSlots([{ ...rule, weekday: 1 }], busy, monday, 1, 0);
    expect(slots.map((s) => s.startsAt.toISOString())).toEqual(["2027-03-01T10:00:00.000Z"]);
  });
  it("respecte les journées bloquées", () => {
    const block = { ...rule, date: new Date("2027-03-01T12:00:00Z"), startMinute: 0, endMinute: 1440, isBlocked: true };
    expect(computeSlots([{ ...rule, weekday: 1 }, block], [], monday, 1, 0)).toHaveLength(0);
  });
});
