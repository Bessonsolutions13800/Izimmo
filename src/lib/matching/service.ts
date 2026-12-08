import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { computeMatch, type MatchProperty } from "./engine";

const propertyInclude = { address: true, transformations: true } as const;
type PropertyRow = Prisma.PropertyGetPayload<{ include: typeof propertyInclude }>;

const toMatchProperty = (p: PropertyRow): MatchProperty => ({
  price: p.askingPrice, city: p.address?.city ?? null, postalCode: p.address?.postalCode ?? null, type: p.type,
  livingArea: p.livingArea, bedrooms: p.bedrooms, equipment: p.equipment, hasGarage: p.hasGarage, hasGarden: p.hasGarden, hasPool: p.hasPool,
  transformations: p.transformations,
});

async function upsert(propertyId: string, projectId: string, r: ReturnType<typeof computeMatch>) {
  if (r.excluded) {
    await db.propertyMatch.deleteMany({ where: { propertyId, buyerProjectId: projectId } });
    return;
  }
  const data = { scoreCurrent: r.scoreCurrent, scorePotential: r.scorePotential, explanation: { items: r.explanation, transformation: r.transformation ?? null } as Prisma.InputJsonValue, computedAt: new Date() };
  await db.propertyMatch.upsert({ where: { propertyId_buyerProjectId: { propertyId, buyerProjectId: projectId } }, create: { propertyId, buyerProjectId: projectId, ...data }, update: data });
}

/** Recalcul déclenché par : nouvelle annonce, modification de prix, transformation, statut. */
export async function recomputeForProperty(propertyId: string) {
  const p = await db.property.findUniqueOrThrow({ where: { id: propertyId }, include: propertyInclude });
  if (p.status !== "PUBLISHED") { await db.propertyMatch.deleteMany({ where: { propertyId } }); return 0; }
  const projects = await db.buyerProject.findMany({ where: { active: true } });
  for (const q of projects) await upsert(p.id, q.id, computeMatch(toMatchProperty(p), q));
  return projects.length;
}

/** Recalcul déclenché par : nouveau projet acheteur, budget ou critères modifiés. */
export async function recomputeForProject(projectId: string) {
  const q = await db.buyerProject.findUniqueOrThrow({ where: { id: projectId } });
  const properties = await db.property.findMany({ where: { status: "PUBLISHED" }, include: propertyInclude });
  for (const p of properties) await upsert(p.id, q.id, computeMatch(toMatchProperty(p), q));
  return properties.length;
}
