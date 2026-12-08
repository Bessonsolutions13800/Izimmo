import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { PAGES } from "@/content/pages";

export const dynamic = "force-dynamic";
const BASE = process.env.APP_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Seules les annonces publiées sont indexables ; vendues, retirées et brouillons en sont exclues.
  const listings = await db.propertyListing.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } });
  return [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/biens`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/tarifs`, changeFrequency: "monthly", priority: 0.7 },
    ...Object.keys(PAGES).map((p) => ({ url: `${BASE}/${p}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...listings.map((l) => ({ url: `${BASE}/annonce/${l.slug}`, lastModified: l.updatedAt, changeFrequency: "daily" as const, priority: 0.8 })),
  ];
}
