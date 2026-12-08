"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, switchActiveRole } from "@/lib/auth/session";
import { audit } from "@/lib/auth/permissions";
import { isRateLimited, rateLimit } from "@/lib/rate-limit";
import type { RoleKey } from "@/generated/prisma/enums";

export type FormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

async function clientKey() {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
}

const RegisterSchema = z.object({
  firstName: z.string().trim().min(1, "Indiquez votre prénom").max(60),
  lastName: z.string().trim().min(1, "Indiquez votre nom").max(60),
  email: z.email("Adresse e-mail invalide").transform((v) => v.toLowerCase()),
  password: z.string().min(10, "10 caractères minimum").max(200),
  profile: z.enum(["vendeur", "acheteur"]),
  cgu: z.literal("on", { error: "Vous devez accepter les conditions générales" }),
});

export async function register(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit(`register:${await clientKey()}`, 10, 3600))) return { error: "Trop de tentatives. Réessayez dans une heure." };
  const parsed = RegisterSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return { fieldErrors: { email: "Un compte existe déjà avec cette adresse. Connectez-vous." } };

  const roles: RoleKey[] = d.profile === "vendeur" ? ["SELLER", "BUYER"] : ["BUYER"];
  const user = await db.user.create({
    data: {
      email: d.email, firstName: d.firstName, lastName: d.lastName, passwordHash: await hashPassword(d.password),
      roles: { create: roles.map((role) => ({ role })) },
      consents: { create: [{ purpose: "cgu", granted: true }, { purpose: "marketing", granted: form.get("marketing") === "on" }] },
      ...(d.profile === "vendeur" ? { sellerProfile: { create: {} } } : {}),
      buyerProfile: { create: {} },
    },
  });
  if (d.profile === "vendeur") {
    const plan = await db.subscriptionPlan.findUnique({ where: { key: "seller_monthly" } });
    if (plan) {
      await db.subscription.create({ data: { userId: user.id, planId: plan.id, status: "TRIALING", provider: "demo", currentPeriodEnd: new Date(Date.now() + 14 * 864e5) } });
    }
  }
  await audit(user.id, "register", "User", user.id);
  await createSession(user.id, roles[0], (await headers()).get("user-agent"));
  redirect(d.profile === "vendeur" ? "/espace/vendeur/biens/nouveau" : "/espace/acheteur");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  // Seuls les échecs comptent : 8 erreurs en 15 minutes bloquent la paire adresse IP / e-mail.
  const key = `login:${await clientKey()}:${email}`;
  if (await isRateLimited(key, 8)) return { error: "Trop de tentatives. Réessayez dans 15 minutes." };
  const user = await db.user.findUnique({ where: { email }, include: { roles: true } });
  // Message identique dans tous les cas : on ne révèle pas si le compte existe.
  if (!user || user.deletedAt || !(await verifyPassword(password, user.passwordHash))) {
    await rateLimit(key, 8, 900);
    return { error: "E-mail ou mot de passe incorrect." };
  }
  const roles = user.roles.map((r) => r.role);
  const preferred: RoleKey = (["SELLER", "AGENT", "BUYER", "ADMIN"] as RoleKey[]).find((r) => roles.includes(r)) ?? roles[0];
  await createSession(user.id, preferred, (await headers()).get("user-agent"));
  await audit(user.id, "login", "User", user.id);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/espace");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function changeRole(form: FormData) {
  const role = String(form.get("role")) as RoleKey;
  await switchActiveRole(role);
  redirect("/espace");
}
