"use server";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { handleVisitorMessage } from "@/lib/assistant/service";
import { bookVisit, getAvailableSlots, SlotUnavailableError } from "@/lib/agenda/service";
import { rateLimit } from "@/lib/rate-limit";
import { recomputeForProject } from "@/lib/matching/service";
import type { WorkflowState } from "@/lib/assistant/qualification";

const VISITOR_COOKIE = "izimmo_visitor";

async function visitorKey() {
  const jar = await cookies();
  let key = jar.get(VISITOR_COOKIE)?.value;
  if (!key || !/^[A-Za-z0-9_-]{20,}$/.test(key)) {
    key = randomBytes(18).toString("base64url");
    jar.set(VISITOR_COOKIE, key, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 180 });
  }
  return key;
}

async function publishedProperty(propertyId: string) {
  const p = await db.property.findFirst({ where: { id: propertyId, status: { in: ["PUBLISHED", "UNDER_OFFER"] } } });
  if (!p) throw new Error("Annonce indisponible");
  return p;
}

export type ChatMessage = { id: string; author: "visitor" | "assistant" | "seller"; body: string; stage?: string | null };
export type ChatSlot = { iso: string };
export type ChatResponse = {
  messages: ChatMessage[];
  quickReplies?: string[];
  slots?: ChatSlot[];
  contact?: { name?: string; email?: string; phone?: string };
  error?: string;
};

export async function loadConversation(propertyId: string): Promise<ChatMessage[]> {
  const key = (await cookies()).get(VISITOR_COOKIE)?.value;
  if (!key) return [];
  const conv = await db.conversation.findUnique({ where: { propertyId_visitorKey: { propertyId, visitorKey: key } }, include: { messages: { orderBy: { createdAt: "asc" }, take: 50 } } });
  return (conv?.messages ?? []).map((m) => ({ id: m.id, author: m.author as ChatMessage["author"], body: m.body, stage: m.routeStage }));
}

export async function sendAssistantMessage(propertyId: string, text: string): Promise<ChatResponse> {
  const clean = String(text ?? "").trim();
  if (!clean) return { messages: [] };
  if (clean.length > 1000) return { messages: [], error: "Message trop long (1 000 caractères maximum)." };
  const key = await visitorKey();
  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0];
  if (!(await rateLimit(`chat:${ip}`, 40, 600))) return { messages: [], error: "Trop de messages en peu de temps. Réessayez dans quelques minutes." };
  await publishedProperty(propertyId);
  const user = await getCurrentUser();
  const result = await handleVisitorMessage({ propertyId, visitorKey: key, text: clean, buyerId: user?.id });
  const response: ChatResponse = { messages: [{ id: result.messageId, author: "assistant", body: result.answer, stage: result.stage }], quickReplies: result.quickReplies };
  if (result.action === "show_slots") {
    response.slots = (await getAvailableSlots(propertyId, 14)).slice(0, 8).map((s) => ({ iso: s.startsAt.toISOString() }));
    const d = (result.workflow as WorkflowState).data;
    response.contact = { name: d.displayName ?? (user ? `${user.firstName} ${user.lastName}` : undefined), email: d.email ?? user?.email, phone: d.phone };
    if (!response.slots.length) response.messages[0].body += "\n\nAucun créneau n'est ouvert pour le moment : le vendeur a été prévenu de votre intérêt.";
  }
  return response;
}

const BookingSchema = z.object({
  propertyId: z.string().min(10), startsAt: z.iso.datetime(),
  name: z.string().trim().min(2, "Indiquez votre nom").max(80), email: z.email("Adresse e-mail invalide"), phone: z.string().trim().max(20).optional(),
});

export async function requestVisit(input: z.input<typeof BookingSchema>): Promise<{ ok?: string; error?: string }> {
  const parsed = BookingSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0];
  if (!(await rateLimit(`visit:${ip}`, 5, 3600))) return { error: "Trop de réservations depuis cet appareil. Réessayez plus tard." };
  await publishedProperty(parsed.data.propertyId);
  const key = await visitorKey();
  const user = await getCurrentUser();
  const conv = await db.conversation.findUnique({ where: { propertyId_visitorKey: { propertyId: parsed.data.propertyId, visitorKey: key } } });
  try {
    const visit = await bookVisit({
      propertyId: parsed.data.propertyId, startsAt: new Date(parsed.data.startsAt), buyerName: parsed.data.name, buyerEmail: parsed.data.email.toLowerCase(),
      buyerPhone: parsed.data.phone || null, buyerId: user?.id, conversationId: conv?.id,
    });
    if (conv) {
      await db.message.create({ data: { conversationId: conv.id, author: "assistant", routeStage: "rules", body: `Votre demande de visite du ${visit.startsAt.toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full", timeStyle: "short" })} est enregistrée. ${visit.status === "CONFIRMED" ? "Elle est confirmée." : "Le vendeur va la confirmer."}` } });
    }
    return { ok: visit.status === "CONFIRMED" ? "Visite confirmée. L'adresse exacte vous sera communiquée par le vendeur." : "Demande envoyée. Le vendeur la confirme, vous serez prévenu." };
  } catch (e) {
    if (e instanceof SlotUnavailableError) return { error: e.message };
    throw e;
  }
}

export async function toggleFavorite(propertyId: string, slug: string) {
  const user = await requireUser();
  const existing = await db.favorite.findUnique({ where: { userId_propertyId: { userId: user.id, propertyId } } });
  if (existing) await db.favorite.delete({ where: { id: existing.id } });
  else { await publishedProperty(propertyId); await db.favorite.create({ data: { userId: user.id, propertyId } }); }
  revalidatePath(`/annonce/${slug}`);
}

const OfferSchema = z.object({
  amount: z.coerce.number().int().min(1000, "Montant invalide"), financing: z.enum(["Comptant", "Prêt avec accord de principe", "Prêt en cours de montage"]),
  conditions: z.string().max(1000).optional(), validDays: z.coerce.number().int().min(1).max(30),
});

export async function submitOffer(propertyId: string, slug: string, _: { ok?: string; error?: string } | undefined, form: FormData) {
  const user = await requireUser();
  const parsed = OfferSchema.safeParse({ ...Object.fromEntries(form), amount: String(form.get("amount") ?? "").replace(/\s/g, "") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const p = await publishedProperty(propertyId);
  if (p.ownerId === user.id) return { error: "Vous ne pouvez pas faire d'offre sur votre propre bien." };
  if (form.get("ack") !== "on") return { error: "Confirmez avoir pris connaissance des conditions." };
  await db.purchaseOffer.create({
    data: { propertyId, buyerId: user.id, amount: parsed.data.amount, financing: parsed.data.financing, conditions: parsed.data.conditions || null, validUntil: new Date(Date.now() + parsed.data.validDays * 864e5) },
  });
  await db.notification.create({ data: { userId: p.ownerId, kind: "offer", title: "Nouvelle offre reçue", body: `${parsed.data.amount.toLocaleString("fr-FR")} €`, href: "/espace/vendeur/offres" } });
  revalidatePath(`/annonce/${slug}`);
  return { ok: "Offre transmise au vendeur. Il vous répondra via IZIMMO." };
}

// ───────── Projet acheteur ─────────

const ProjectSchema = z.object({
  name: z.string().trim().min(2).max(60), budgetMax: z.coerce.number().int().min(10000), worksBudget: z.coerce.number().int().min(0).optional(),
  cities: z.string().max(300), types: z.array(z.enum(["HOUSE", "APARTMENT", "VILLA", "LOFT", "LAND"])).min(1, "Choisissez au moins un type de bien"),
  minArea: z.coerce.number().min(0).optional(), minBedrooms: z.coerce.number().int().min(0).max(20).optional(),
  mustHave: z.string().max(300), acceptsWorks: z.boolean(), financingStatus: z.string().max(40).optional(), timeline: z.string().max(40).optional(),
});

export async function saveBuyerProject(projectId: string | null, _: { ok?: string; error?: string } | undefined, form: FormData) {
  const user = await requireUser();
  const raw = Object.fromEntries([...form.entries()].filter(([k, v]) => v !== "" && k !== "types"));
  const parsed = ProjectSchema.safeParse({ ...raw, types: form.getAll("types"), acceptsWorks: form.get("acceptsWorks") === "on" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = {
    name: d.name, budgetMax: d.budgetMax, worksBudget: d.worksBudget ?? null, types: d.types, minArea: d.minArea ?? null, minBedrooms: d.minBedrooms ?? null,
    cities: d.cities.split(",").map((s) => s.trim()).filter(Boolean), mustHave: d.mustHave.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    acceptsWorks: d.acceptsWorks, financingStatus: d.financingStatus ?? null, timeline: d.timeline ?? null,
  };
  let id = projectId;
  if (id) {
    const existing = await db.buyerProject.findFirst({ where: { id, userId: user.id } });
    if (!existing) return { error: "Projet introuvable." };
    await db.buyerProject.update({ where: { id }, data });
  } else {
    id = (await db.buyerProject.create({ data: { ...data, userId: user.id } })).id;
  }
  const n = await recomputeForProject(id);
  revalidatePath("/espace/acheteur", "layout");
  return { ok: `Projet enregistré. ${n} annonces analysées.` };
}
