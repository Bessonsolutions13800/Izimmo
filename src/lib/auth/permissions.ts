import "server-only";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import type { CurrentUser } from "./session";

/**
 * Isolation des données : un bien n'est accessible en écriture qu'à son propriétaire
 * (ou à un administrateur). Renvoie 404 plutôt que 403 pour ne pas révéler l'existence du bien.
 */
export async function getOwnedProperty(user: CurrentUser, propertyId: string) {
  const property = await db.property.findUnique({ where: { id: propertyId }, include: { address: true, listing: true } });
  if (!property) notFound();
  if (property.ownerId !== user.id && !user.roles.includes("ADMIN")) notFound();
  return property;
}

export async function audit(userId: string | null, action: string, entity: string, entityId?: string, meta?: object) {
  await db.auditLog.create({ data: { userId, action, entity, entityId, meta: meta ?? undefined } });
}
