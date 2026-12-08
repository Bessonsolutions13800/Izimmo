import { PageHeader } from "@/components/app/AppShell";
import { ProjectForm } from "@/components/app/ProjectForm";
import { requireRole } from "@/lib/auth/session";

export default async function NewProject() {
  await requireRole("BUYER");
  return (<><PageHeader title="Nouveau projet" subtitle="Plus il est précis, plus les propositions seront justes." /><ProjectForm project={null} /></>);
}
