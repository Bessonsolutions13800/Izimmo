"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/auth/session";
import { audit, getOwnedProperty } from "@/lib/auth/permissions";
import { addKnowledgeEntry, answerPendingQuestion, invalidateForFields } from "@/lib/assistant/service";
import { recomputeForProperty } from "@/lib/matching/service";
import { estimate, CONDITION_ADJUSTMENT } from "@/lib/property/valuation";
import { generateListing } from "@/lib/property/listing";
import { buildVisitPreparation } from "@/lib/agenda/preparation";
import { slugify } from "@/lib/format";
import { publicationMissing } from "@/lib/property/publication";

export type ActionState = { ok?: string; error?: string } | undefined;

// ───────── Saisie guidée du bien ─────────

type FieldKind = "int" | "float" | "bool" | "str" | "list" | "enum";
const FIELDS: Record<string, { kind: FieldKind; values?: readonly string[]; min?: number; max?: number }> = {
  type: { kind: "enum", values: ["HOUSE", "APARTMENT", "LAND", "LOFT", "VILLA", "OTHER"] },
  livingArea: { kind: "float", min: 5, max: 5000 }, landArea: { kind: "float", min: 0, max: 1_000_000 },
  rooms: { kind: "int", min: 1, max: 60 }, bedrooms: { kind: "int", min: 0, max: 40 }, bathrooms: { kind: "int", min: 0, max: 20 },
  yearBuilt: { kind: "int", min: 1000, max: 2035 },
  condition: { kind: "enum", values: ["NEW", "EXCELLENT", "GOOD", "TO_REFRESH", "TO_RENOVATE"] },
  heating: { kind: "str" }, energyClass: { kind: "enum", values: ["A", "B", "C", "D", "E", "F", "G", "NC"] },
  ghgClass: { kind: "enum", values: ["A", "B", "C", "D", "E", "F", "G", "NC"] },
  energyCostMin: { kind: "int", min: 0, max: 100000 }, energyCostMax: { kind: "int", min: 0, max: 100000 },
  monthlyCharges: { kind: "int", min: 0, max: 100000 }, propertyTax: { kind: "int", min: 0, max: 100000 },
  isCondo: { kind: "bool" }, condoLots: { kind: "int", min: 1, max: 10000 }, condoProceedings: { kind: "bool" },
  equipment: { kind: "list" }, parking: { kind: "str" }, hasGarage: { kind: "bool" }, hasGarden: { kind: "bool" }, hasPool: { kind: "bool" },
  hasFiber: { kind: "bool" }, orientation: { kind: "str" }, worksDone: { kind: "str" }, worksNeeded: { kind: "str" },
  askingPrice: { kind: "int", min: 1000, max: 100_000_000 }, regulatoryNotes: { kind: "str" },
};
const ADDRESS = ["street", "postalCode", "city", "publicArea"] as const;
const LABELS: Record<string, string> = { livingArea: "Surface habitable", askingPrice: "Prix", rooms: "Nombre de pièces", yearBuilt: "Année de construction", postalCode: "Code postal" };

function parseFields(form: FormData): { data: Record<string, unknown>; error?: string } {
  const data: Record<string, unknown> = {};
  for (const [key, spec] of Object.entries(FIELDS)) {
    if (spec.kind === "bool") {
      if (form.has(`${key}__present`)) data[key] = form.get(key) === "on" || form.get(key) === "true";
      continue;
    }
    if (!form.has(key)) continue;
    const raw = String(form.get(key) ?? "").trim();
    if (raw === "") { data[key] = spec.kind === "list" ? [] : null; continue; }
    if (spec.kind === "int" || spec.kind === "float") {
      const n = spec.kind === "int" ? parseInt(raw.replace(/\s/g, ""), 10) : parseFloat(raw.replace(",", ".").replace(/\s/g, ""));
      if (Number.isNaN(n) || (spec.min != null && n < spec.min) || (spec.max != null && n > spec.max)) return { data, error: `${LABELS[key] ?? key} : valeur invalide.` };
      data[key] = n;
    } else if (spec.kind === "enum") {
      if (!spec.values!.includes(raw)) return { data, error: `Valeur non autorisée pour ${key}.` };
      data[key] = raw;
    } else if (spec.kind === "list") {
      data[key] = raw.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 30);
    } else data[key] = raw.slice(0, 2000);
  }
  return { data };
}

export async function createDraftProperty() {
  const user = await requireRole("SELLER");
  const p = await db.property.create({
    data: {
      ownerId: user.id, assistant: { create: { firstName: "Camille" } },
      knowledgeBase: { create: { scope: "PROPERTY", name: "Connaissances du bien" } },
      availabilities: { create: [{ weekday: 6, startMinute: 600, endMinute: 720 }] },
    },
  });
  await audit(user.id, "create", "Property", p.id);
  redirect(`/espace/vendeur/biens/${p.id}/saisie?etape=1`);
}

export async function saveWizardStep(propertyId: string, step: number, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const property = await getOwnedProperty(user, propertyId);
  const { data, error } = parseFields(form);
  if (error) return { error };

  if (ADDRESS.some((k) => form.has(k))) {
    const addr = Object.fromEntries(ADDRESS.map((k) => [k, String(form.get(k) ?? "").trim() || null]));
    if (!addr.city || !addr.postalCode || !/^\d{5}$/.test(addr.postalCode)) return { error: "Indiquez une ville et un code postal à 5 chiffres." };
    await db.propertyAddress.upsert({
      where: { propertyId },
      create: { propertyId, postalCode: addr.postalCode, city: addr.city, street: addr.street, publicArea: addr.publicArea },
      update: { postalCode: addr.postalCode, city: addr.city, street: addr.street, publicArea: addr.publicArea },
    });
  }

  const changed = Object.keys(data).filter((k) => JSON.stringify((property as Record<string, unknown>)[k]) !== JSON.stringify(data[k]));
  const next = form.get("intent") === "next" ? Math.min(6, step + 1) : step;
  await db.property.update({
    where: { id: propertyId },
    data: { ...(data as Prisma.PropertyUpdateInput), wizardStep: Math.max(property.wizardStep, next) },
  });

  if (changed.length) {
    await invalidateForFields(propertyId, changed);
    if (property.status === "PUBLISHED") await recomputeForProperty(propertyId);
    await audit(user.id, "update", "Property", propertyId, { changed });
  }
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
  if (form.get("intent") === "next") {
    redirect(step >= 6 ? `/espace/vendeur/biens/${propertyId}` : `/espace/vendeur/biens/${propertyId}/saisie?etape=${next}`);
  }
  return { ok: "Brouillon enregistré." };
}

export async function addPhoto(propertyId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, propertyId);
  const url = String(form.get("url") ?? "").trim();
  const parsed = z.url({ protocol: /^https$/ }).safeParse(url);
  if (!parsed.success) return { error: "Indiquez une adresse d'image commençant par https://" };
  const count = await db.propertyMedia.count({ where: { propertyId } });
  if (count >= 30) return { error: "30 photos maximum par bien." };
  await db.propertyMedia.create({ data: { propertyId, url, alt: String(form.get("alt") ?? "").slice(0, 120) || null, position: count, isGenerated: form.get("isGenerated") === "on" } });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
  return { ok: "Photo ajoutée." };
}

export async function removePhoto(propertyId: string, mediaId: string) {
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, propertyId);
  await db.propertyMedia.deleteMany({ where: { id: mediaId, propertyId } });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
}

export async function toggleDocument(propertyId: string, kind: string, name: string) {
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, propertyId);
  const existing = await db.propertyDocument.findFirst({ where: { propertyId, kind } });
  if (existing) await db.propertyDocument.delete({ where: { id: existing.id } });
  else await db.propertyDocument.create({ data: { propertyId, kind, name } });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
}

// ───────── Estimation et annonce ─────────

export async function runValuation(propertyId: string): Promise<void> {
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, propertyId);
  if (!p.address || !p.livingArea) return;
  const type = p.type === "VILLA" || p.type === "LOFT" ? "HOUSE" : p.type;
  const rows = await db.dvfTransaction.findMany({ where: { postalCode: p.address.postalCode, type }, orderBy: { mutationAt: "desc" }, take: 200 });
  const v = estimate(p.livingArea, rows, CONDITION_ADJUSTMENT[p.condition ?? "GOOD"] ?? 0);
  if (v) {
    await db.propertyValuation.create({
      data: { propertyId, low: v.low, median: v.median, high: v.high, pricePerSqm: v.pricePerSqm, comparablesCount: v.comparablesCount, confidence: v.confidence, dataSource: v.source, dataDate: v.dataDate, comparables: v.comparables as unknown as Prisma.InputJsonValue },
    });
  } else {
    await db.propertyValuation.create({ data: { propertyId, low: 0, median: 0, high: 0, pricePerSqm: 0, comparablesCount: rows.length, confidence: "insuffisante", dataSource: rows[0]?.source ?? "Aucune donnée", dataDate: new Date(), comparables: [] } });
  }
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
}

export async function generateListingDraft(propertyId: string): Promise<void> {
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, propertyId);
  if (!p.address) return;
  const count = await db.propertyTransformation.count({ where: { propertyId } });
  const gen = generateListing({ ...p, city: p.address.city, publicArea: p.address.publicArea, transformationsCount: count });
  const slug = `${slugify(`${p.type === "APARTMENT" ? "appartement" : "maison"}-${p.address.city}`)}-${p.id.slice(-6)}`;
  await db.propertyListing.upsert({
    where: { propertyId },
    create: { propertyId, slug, title: gen.title, description: gen.description, highlights: gen.highlights, status: "PENDING_VALIDATION" },
    update: { title: gen.title, description: gen.description, highlights: gen.highlights, status: p.listing?.status === "PUBLISHED" ? "PUBLISHED" : "PENDING_VALIDATION" },
  });
  await db.property.update({ where: { id: propertyId }, data: { regulatoryNotes: gen.regulatory.join("\n") } });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
}

const ListingSchema = z.object({ title: z.string().trim().min(10, "Titre trop court").max(120), description: z.string().trim().min(80, "La description doit faire au moins 80 caractères").max(6000), highlights: z.string().max(1000) });

export async function saveListing(propertyId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, propertyId);
  if (!p.listing) return { error: "Générez d'abord une proposition d'annonce." };
  const parsed = ListingSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.propertyListing.update({
    where: { propertyId },
    data: { title: parsed.data.title, description: parsed.data.description, highlights: parsed.data.highlights.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 10) },
  });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
  return { ok: "Annonce enregistrée." };
}

/** Checklist de publication : le vendeur valide explicitement, rien n'est publié automatiquement. */
export async function publishListing(propertyId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, propertyId);
  const missing = publicationMissing(p);
  if (missing.length) return { error: `Avant de publier : ${missing.join(", ")}.` };
  if (form.get("certify") !== "on") return { error: "Confirmez l'exactitude des informations pour publier." };
  if (!p.listing) return { error: "Générez d'abord une proposition d'annonce." };
  await db.$transaction([
    db.propertyListing.update({ where: { propertyId }, data: { status: "PUBLISHED", validatedAt: new Date(), publishedAt: p.listing.publishedAt ?? new Date() } }),
    db.property.update({ where: { id: propertyId }, data: { status: "PUBLISHED" } }),
  ]);
  await recomputeForProperty(propertyId);
  await audit(user.id, "publish", "Property", propertyId);
  revalidatePath("/biens");
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
  return { ok: "Annonce publiée." };
}

export async function unpublishListing(propertyId: string) {
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, propertyId);
  await db.$transaction([
    db.propertyListing.update({ where: { propertyId }, data: { status: "PAUSED" } }),
    db.property.update({ where: { id: propertyId }, data: { status: "WITHDRAWN" } }),
  ]);
  await recomputeForProperty(propertyId);
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
}

// ───────── Assistant et connaissances ─────────

export async function saveAssistant(propertyId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, propertyId);
  const list = (k: string) => String(form.get(k) ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 20);
  const autonomy = String(form.get("autonomy"));
  if (!["ANSWER_ONLY", "ANSWER_AND_QUALIFY", "ANSWER_QUALIFY_BOOK"].includes(autonomy)) return { error: "Niveau d'autonomie invalide." };
  const firstName = String(form.get("firstName") ?? "").trim().slice(0, 30);
  if (!firstName) return { error: "Donnez un prénom à votre assistant." };
  await db.realEstateAssistant.update({
    where: { propertyId },
    data: {
      firstName, tone: String(form.get("tone") ?? "chaleureux").slice(0, 30), welcomeMessage: String(form.get("welcomeMessage") ?? "").slice(0, 500),
      instructions: String(form.get("instructions") ?? "").slice(0, 2000) || null, confidentialTopics: list("confidentialTopics"),
      humanHandoffTopics: list("humanHandoffTopics"), autonomy: autonomy as "ANSWER_ONLY",
      autoConfirmVisits: form.get("autoConfirmVisits") === "on", requireQualificationBeforeVisit: form.get("requireQualificationBeforeVisit") === "on",
    },
  });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
  return { ok: "Assistant mis à jour." };
}

export async function answerQuestion(pendingId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const answer = String(form.get("answer") ?? "").trim();
  if (answer.length < 2) return { error: "Rédigez une réponse." };
  try {
    await answerPendingQuestion(pendingId, user.id, answer.slice(0, 2000), form.get("isPublic") === "on");
  } catch {
    return { error: "Question introuvable." };
  }
  revalidatePath("/espace/vendeur", "layout");
  return { ok: "Réponse enregistrée : l'assistant la réutilisera." };
}

export async function dismissQuestion(pendingId: string) {
  const user = await requireRole("SELLER");
  const pending = await db.pendingQuestion.findUnique({ where: { id: pendingId }, include: { knowledgeBase: { include: { property: true } } } });
  if (pending?.knowledgeBase.property?.ownerId !== user.id) return;
  await db.pendingQuestion.update({ where: { id: pendingId }, data: { status: "DISMISSED" } });
  revalidatePath("/espace/vendeur", "layout");
}

export async function addKnowledge(propertyId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, propertyId);
  const kb = await db.knowledgeBase.findUnique({ where: { propertyId: p.id } });
  const question = String(form.get("question") ?? "").trim(), answer = String(form.get("answer") ?? "").trim();
  if (!kb || question.length < 5 || answer.length < 2) return { error: "Renseignez une question et sa réponse." };
  await addKnowledgeEntry(kb.id, question.slice(0, 300), answer.slice(0, 2000), user.id, form.get("isPublic") === "on");
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
  return { ok: "Connaissance ajoutée." };
}

export async function archiveKnowledge(propertyId: string, entryId: string) {
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, propertyId);
  const kb = await db.knowledgeBase.findUnique({ where: { propertyId: p.id } });
  if (!kb) return;
  await db.knowledgeEntry.updateMany({ where: { id: entryId, knowledgeBaseId: kb.id }, data: { status: "ARCHIVED" } });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
}

export async function revalidateKnowledge(propertyId: string, entryId: string) {
  const user = await requireRole("SELLER");
  const p = await getOwnedProperty(user, propertyId);
  const kb = await db.knowledgeBase.findUnique({ where: { propertyId: p.id } });
  if (!kb) return;
  await db.knowledgeEntry.updateMany({ where: { id: entryId, knowledgeBaseId: kb.id }, data: { status: "VALIDATED", validatedAt: new Date(), validatedById: user.id } });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
}

// ───────── Disponibilités et visites ─────────

const AvailabilitySchema = z.object({
  weekday: z.coerce.number().int().min(0).max(6).optional(),
  date: z.string().optional(),
  start: z.string().regex(/^\d{2}:\d{2}$/), end: z.string().regex(/^\d{2}:\d{2}$/),
  slotMinutes: z.coerce.number().int().min(15).max(180), bufferMinutes: z.coerce.number().int().min(0).max(120),
  mode: z.enum(["weekly", "date", "block"]),
});
const toMin = (hhmm: string) => parseInt(hhmm.slice(0, 2)) * 60 + parseInt(hhmm.slice(3));

export async function addAvailability(propertyId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, propertyId);
  const parsed = AvailabilitySchema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => v !== "")));
  if (!parsed.success) return { error: "Vérifiez les horaires saisis." };
  const d = parsed.data;
  const startMinute = toMin(d.start), endMinute = toMin(d.end);
  if (endMinute <= startMinute) return { error: "L'heure de fin doit suivre l'heure de début." };
  if (d.mode !== "weekly" && !d.date) return { error: "Choisissez une date." };
  await db.availability.create({
    data: {
      propertyId, startMinute, endMinute, slotMinutes: d.slotMinutes, bufferMinutes: d.bufferMinutes,
      weekday: d.mode === "weekly" ? d.weekday ?? 6 : null, date: d.mode !== "weekly" ? new Date(`${d.date}T12:00:00Z`) : null, isBlocked: d.mode === "block",
    },
  });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
  return { ok: d.mode === "block" ? "Période bloquée." : "Disponibilité ajoutée." };
}

export async function removeAvailability(propertyId: string, id: string) {
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, propertyId);
  await db.availability.deleteMany({ where: { id, propertyId } });
  revalidatePath(`/espace/vendeur/biens/${propertyId}`, "layout");
}

async function ownedVisit(visitId: string) {
  const user = await requireRole("SELLER");
  const visit = await db.visit.findUnique({ where: { id: visitId }, include: { property: true } });
  if (!visit || visit.property.ownerId !== user.id) throw new Error("Visite introuvable");
  return { user, visit };
}

export async function setVisitStatus(visitId: string, status: "CONFIRMED" | "CANCELLED" | "DONE" | "NO_SHOW") {
  const { visit } = await ownedVisit(visitId);
  await db.visit.update({ where: { id: visitId }, data: { status } });
  if (visit.buyerId) {
    const label = { CONFIRMED: "confirmée", CANCELLED: "annulée par le vendeur", DONE: "marquée comme effectuée", NO_SHOW: "marquée comme non honorée" }[status];
    await db.notification.create({ data: { userId: visit.buyerId, kind: "visit", title: `Visite ${label}`, body: visit.startsAt.toLocaleString("fr-FR", { timeZone: "Europe/Paris" }), href: "/espace/acheteur/visites" } });
  }
  revalidatePath("/espace/vendeur", "layout");
}

export async function refreshPreparation(visitId: string) {
  await ownedVisit(visitId);
  await buildVisitPreparation(visitId);
  revalidatePath(`/espace/vendeur/visites/${visitId}`);
}

export async function saveVisitNotes(visitId: string, _: ActionState, form: FormData): Promise<ActionState> {
  await ownedVisit(visitId);
  await db.visit.update({ where: { id: visitId }, data: { notes: String(form.get("notes") ?? "").slice(0, 4000) } });
  revalidatePath(`/espace/vendeur/visites/${visitId}`);
  return { ok: "Compte rendu enregistré." };
}

// ───────── Offres ─────────

export async function respondToOffer(offerId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const offer = await db.purchaseOffer.findUnique({ where: { id: offerId }, include: { property: true } });
  if (!offer || offer.property.ownerId !== user.id) return { error: "Offre introuvable." };
  const decision = String(form.get("decision"));
  if (decision === "counter") {
    const amount = parseInt(String(form.get("counterAmount") ?? "").replace(/\s/g, ""), 10);
    if (!amount || amount < 1000) return { error: "Indiquez le montant de votre contre-proposition." };
    await db.purchaseOffer.update({ where: { id: offerId }, data: { status: "COUNTERED", counterAmount: amount } });
  } else if (decision === "accept") {
    await db.purchaseOffer.update({ where: { id: offerId }, data: { status: "ACCEPTED_BY_SELLER" } });
    await db.property.update({ where: { id: offer.propertyId }, data: { status: "UNDER_OFFER" } });
  } else if (decision === "decline") {
    await db.purchaseOffer.update({ where: { id: offerId }, data: { status: "DECLINED" } });
  } else return { error: "Choisissez une réponse." };
  await db.notification.create({ data: { userId: offer.buyerId, kind: "offer", title: "Réponse à votre offre", body: offer.property.id, href: "/espace/acheteur" } });
  await audit(user.id, `offer_${decision}`, "PurchaseOffer", offerId);
  revalidatePath("/espace/vendeur/offres");
  return { ok: decision === "accept" ? "Offre acceptée sous réserve : rapprochez-vous du notaire pour l'avant-contrat." : "Réponse envoyée." };
}
