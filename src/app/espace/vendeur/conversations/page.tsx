import { PageHeader } from "@/components/app/AppShell";
import { ConversationList } from "@/components/app/ConversationList";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function ConversationsPage() {
  const user = await requireRole("SELLER");
  const ids = (await db.property.findMany({ where: { ownerId: user.id }, select: { id: true } })).map((p) => p.id);
  return (<><PageHeader title="Conversations" subtitle="Échanges entre les acheteurs et votre assistant, avec le projet qualifié de chacun." /><ConversationList propertyIds={ids} /></>);
}
