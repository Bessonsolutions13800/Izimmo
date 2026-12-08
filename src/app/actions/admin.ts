"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { audit } from "@/lib/auth/permissions";

export async function toggleFlag(key: string) {
  const user = await requireRole("ADMIN");
  const flag = await db.featureFlag.findUniqueOrThrow({ where: { key } });
  await db.featureFlag.update({ where: { key }, data: { enabled: !flag.enabled } });
  await audit(user.id, flag.enabled ? "disable" : "enable", "FeatureFlag", key);
  revalidatePath("/espace/admin", "layout");
}

export async function updatePlan(planId: string, _: { ok?: string; error?: string } | undefined, form: FormData) {
  const user = await requireRole("ADMIN");
  const price = Math.round(parseFloat(String(form.get("price") ?? "").replace(",", ".")) * 100);
  const included = parseInt(String(form.get("includedProperties")), 10);
  const sims = parseInt(String(form.get("aiSimulationsPerMonth")), 10);
  if (Number.isNaN(price) || price < 0 || Number.isNaN(included) || included < 0 || Number.isNaN(sims) || sims < 0) return { error: "Valeurs invalides." };
  await db.subscriptionPlan.update({ where: { id: planId }, data: { priceCents: price, includedProperties: included, aiSimulationsPerMonth: sims, active: form.get("active") === "on" } });
  await audit(user.id, "update", "SubscriptionPlan", planId, { price, included, sims });
  revalidatePath("/espace/admin", "layout");
  return { ok: "Offre mise à jour." };
}
