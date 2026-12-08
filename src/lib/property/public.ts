import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

export const getPublicListing = cache(async (slug: string) => {
  const listing = await db.propertyListing.findUnique({
    where: { slug },
    include: { property: { include: { address: true, media: { orderBy: { position: "asc" } }, transformations: true, assistant: true } } },
  });
  if (!listing || listing.status === "DRAFT" || listing.status === "PENDING_VALIDATION") return null;
  return listing;
});
