import "server-only";
import { db } from "@/lib/db";

/** Limiteur à fenêtre fixe stocké en base (remplaçable par Redis en production). */
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSeconds * 1000);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."resetAt" < ${now} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" < ${now} THEN ${resetAt} ELSE "RateLimitBucket"."resetAt" END
    RETURNING "count"`;
  return (rows[0]?.count ?? 0) <= max;
}

/** Lecture seule : la clé a-t-elle déjà atteint sa limite dans la fenêtre en cours ? */
export async function isRateLimited(key: string, max: number): Promise<boolean> {
  const b = await db.rateLimitBucket.findUnique({ where: { key } });
  return !!b && b.resetAt > new Date() && b.count >= max;
}
