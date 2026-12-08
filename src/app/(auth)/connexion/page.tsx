import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="display-l">Bon retour.</h1>
      <p className="mt-3 text-[var(--color-ardoise)]">Pas encore de compte ? <Link href="/inscription" className="font-semibold text-[var(--color-foret)] underline underline-offset-4">Créez-le en une minute</Link>.</p>
      <LoginForm next={next} />
      <div className="notice mt-8 text-sm">
        <p className="font-semibold">Comptes de démonstration</p>
        <p>vendeur@demo.izimmo.fr, acheteur@demo.izimmo.fr ou admin@demo.izimmo.fr, mot de passe <code>Demo-izimmo-2026</code>.</p>
      </div>
    </>
  );
}
