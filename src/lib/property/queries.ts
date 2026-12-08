import "server-only";
import { db } from "@/lib/db";

export async function sellerOverview(userId: string) {
  const properties = await db.property.findMany({
    where: { ownerId: userId },
    include: { address: true, listing: true, media: { orderBy: { position: "asc" }, take: 1 }, _count: { select: { favorites: true, conversations: true, matches: true, offers: true } } },
    orderBy: { updatedAt: "desc" },
  });
  const ids = properties.map((p) => p.id);
  const now = new Date();
  const [visitsUpcoming, visitsDone, toConfirm, pending, qualified, docs] = await Promise.all([
    db.visit.count({ where: { propertyId: { in: ids }, status: { in: ["REQUESTED", "CONFIRMED"] }, startsAt: { gte: now } } }),
    db.visit.count({ where: { propertyId: { in: ids }, status: "DONE" } }),
    db.visit.findMany({ where: { propertyId: { in: ids }, status: "REQUESTED", startsAt: { gte: now } }, include: { property: { include: { address: true } } }, orderBy: { startsAt: "asc" }, take: 5 }),
    db.pendingQuestion.findMany({ where: { status: "OPEN", knowledgeBase: { propertyId: { in: ids } } }, include: { knowledgeBase: { include: { property: { include: { address: true } } } } }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.buyerQualification.count({ where: { conversation: { propertyId: { in: ids } }, score: { gte: 60 } } }),
    db.propertyDocument.findMany({ where: { propertyId: { in: ids } }, select: { propertyId: true, kind: true } }),
  ]);
  return { properties, visitsUpcoming, visitsDone, toConfirm, pending, qualified, docs };
}

export const REQUIRED_DOCS: [string, string][] = [
  ["dpe", "Diagnostic de performance énergétique"],
  ["electricite", "Diagnostic électricité"],
  ["erp", "État des risques (ERP)"],
  ["taxe_fonciere", "Avis de taxe foncière"],
  ["titre", "Titre de propriété"],
];
