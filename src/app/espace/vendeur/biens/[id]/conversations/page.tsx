import { requireRole } from "@/lib/auth/session";
import { getOwnedProperty } from "@/lib/auth/permissions";
import { ConversationList } from "@/components/app/ConversationList";

export default async function PropertyConversations({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("SELLER");
  await getOwnedProperty(user, id);
  return <ConversationList propertyIds={[id]} />;
}
