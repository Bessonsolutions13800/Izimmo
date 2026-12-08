import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { db } from "@/lib/db";
import type { RoleKey } from "@/generated/prisma/enums";

export const SESSION_COOKIE = "izimmo_session";
const SESSION_DAYS = 30;

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export async function createSession(userId: string, activeRole: RoleKey, userAgent?: string | null) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.session.create({
    data: { userId, tokenHash: sha256(token), activeRole, expiresAt, userAgent: userAgent?.slice(0, 200) },
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export type CurrentUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: RoleKey[];
  activeRole: RoleKey;
  sessionId: string;
};

/** Utilisateur courant, mis en cache pour la durée d'une requête. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { include: { roles: true } } },
  });
  if (!session || session.expiresAt < new Date() || session.user.deletedAt) return null;
  const roles = [...new Set(session.user.roles.map((r) => r.role))];
  return {
    id: session.user.id,
    email: session.user.email,
    firstName: session.user.firstName,
    lastName: session.user.lastName,
    roles,
    activeRole: roles.includes(session.activeRole) ? session.activeRole : roles[0],
    sessionId: session.id,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  return user;
}

export async function requireRole(...allowed: RoleKey[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.roles.some((r) => allowed.includes(r) || r === "ADMIN")) redirect("/espace");
  return user;
}

export async function switchActiveRole(role: RoleKey) {
  const user = await requireUser();
  if (!user.roles.includes(role)) throw new Error("Rôle non attribué");
  await db.session.update({ where: { id: user.sessionId }, data: { activeRole: role } });
}
