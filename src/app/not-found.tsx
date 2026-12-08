import Link from "next/link";
import { Logo } from "@/components/site/Logo";

export default function NotFound() {
  return (
    <main className="wrap grid min-h-svh content-center gap-6 py-16">
      <Logo />
      <h1 className="display-l max-w-[14ch]">Cette page n'existe pas, ou plus.</h1>
      <p className="lead">L'annonce a peut-être été retirée, ou l'adresse contient une erreur.</p>
      <div className="flex flex-wrap gap-3"><Link href="/biens" className="btn btn-primary">Voir les biens à vendre</Link><Link href="/" className="btn btn-ghost">Accueil</Link></div>
    </main>
  );
}
