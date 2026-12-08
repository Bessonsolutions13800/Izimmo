import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";

const HOME: Record<string, string> = { SELLER: "/espace/vendeur", BUYER: "/espace/acheteur", ADMIN: "/espace/admin", SUPPORT: "/espace/admin", AGENT: "/espace/pro", AGENCY_ADMIN: "/espace/pro" };

export default async function EspaceIndex() {
  const user = await requireUser();
  redirect(HOME[user.activeRole] ?? "/espace/acheteur");
}
