import "server-only";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { computeSlots } from "./slots";
import { buildVisitPreparation } from "./preparation";

export async function getAvailableSlots(propertyId: string, days = 14) {
  const from = new Date();
  const [rules, visits] = await Promise.all([
    db.availability.findMany({ where: { propertyId } }),
    db.visit.findMany({ where: { propertyId, status: { in: ["REQUESTED", "CONFIRMED"] }, endsAt: { gte: from } }, select: { startsAt: true, endsAt: true } }),
  ]);
  return computeSlots(rules, visits, from, days);
}

export class SlotUnavailableError extends Error {
  constructor() { super("Ce créneau vient d'être réservé. Merci d'en choisir un autre."); }
}

/**
 * Réservation transactionnelle : la contrainte d'exclusion PostgreSQL `visit_no_overlap`
 * garantit qu'aucune double réservation n'est possible, même en cas de requêtes simultanées.
 */
export async function bookVisit(input: {
  propertyId: string; startsAt: Date; buyerName: string; buyerEmail: string; buyerPhone?: string | null;
  buyerId?: string | null; conversationId?: string | null;
}) {
  const slots = await getAvailableSlots(input.propertyId, 30);
  const slot = slots.find((s) => s.startsAt.getTime() === input.startsAt.getTime());
  if (!slot) throw new SlotUnavailableError();
  const assistant = await db.realEstateAssistant.findUnique({ where: { propertyId: input.propertyId } });
  try {
    const visit = await db.visit.create({
      data: {
        propertyId: input.propertyId, startsAt: slot.startsAt, endsAt: slot.endsAt,
        buyerName: input.buyerName, buyerEmail: input.buyerEmail, buyerPhone: input.buyerPhone,
        buyerId: input.buyerId, conversationId: input.conversationId,
        status: assistant?.autoConfirmVisits ? "CONFIRMED" : "REQUESTED",
      },
      include: { property: true },
    });
    await buildVisitPreparation(visit.id);
    await db.notification.create({
      data: {
        userId: visit.property.ownerId, kind: "visit", title: "Nouvelle demande de visite",
        body: `${visit.buyerName} — ${visit.startsAt.toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}`,
        href: `/espace/vendeur/visites/${visit.id}`,
      },
    });
    return visit;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError || String(e).includes("visit_no_overlap")) throw new SlotUnavailableError();
    throw e;
  }
}
