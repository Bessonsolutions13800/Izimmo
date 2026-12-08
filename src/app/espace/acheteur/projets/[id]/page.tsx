import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/AppShell";
import { ProjectForm } from "@/components/app/ProjectForm";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("BUYER");
  const project = await db.buyerProject.findFirst({ where: { id: (await params).id, userId: user.id } });
  if (!project) notFound();
  return (<><PageHeader title={project.name} /><ProjectForm project={project} /></>);
}
