import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Créer un compte", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ profil?: string }> }) {
  const { profil } = await searchParams;
  return (
    <>
      <h1 className="display-l">Créer votre compte</h1>
      <p className="mt-3 text-[var(--color-ardoise)]">Déjà inscrit ? <Link href="/connexion" className="font-semibold text-[var(--color-foret)] underline underline-offset-4">Connectez-vous</Link>.</p>
      <RegisterForm defaultProfile={profil === "vendeur" ? "vendeur" : "acheteur"} />
    </>
  );
}
