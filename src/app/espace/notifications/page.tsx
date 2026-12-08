import Link from "next/link";
import { PageHeader, EmptyState } from "@/components/app/AppShell";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 });
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  return (
    <>
      <PageHeader title="Notifications" />
      {!items.length ? <EmptyState title="Aucune notification." /> : (
        <ul className="divide-y divide-[var(--color-mineral-2)] border-y border-[var(--color-mineral-2)]">
          {items.map((n) => (
            <li key={n.id} className="py-3">
              {n.href ? <Link href={n.href} className="font-semibold hover:underline">{n.title}</Link> : <p className="font-semibold">{n.title}</p>}
              {!n.readAt && <span className="chip ml-2">Nouveau</span>}
              <p className="text-[var(--color-ardoise)]">{n.body}</p>
              <p className="text-xs text-[var(--color-ardoise)]">{formatDateTime(n.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
