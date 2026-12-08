"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { register } from "@/app/actions/auth";

export function RegisterForm({ defaultProfile }: { defaultProfile: "vendeur" | "acheteur" }) {
  const [state, action, pending] = useActionState(register, undefined);
  const [profile, setProfile] = useState(defaultProfile);
  const err = (k: string) => state?.fieldErrors?.[k];
  return (
    <form action={action} className="mt-8 grid gap-5" noValidate>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-2 text-sm font-semibold">Je souhaite</legend>
        {([["vendeur", "Vendre mon bien", "9 € TTC/mois, 14 jours offerts"], ["acheteur", "Acheter un bien", "Gratuit"]] as const).map(([v, t, s]) => (
          <label key={v} className={`cursor-pointer rounded-xl border-2 p-4 ${profile === v ? "border-[var(--color-foret)] bg-[var(--color-papier)]" : "border-[var(--color-mineral)]"}`}>
            <input type="radio" name="profile" value={v} checked={profile === v} onChange={() => setProfile(v)} className="sr-only" />
            <span className="block font-semibold">{t}</span><span className="text-sm text-[var(--color-ardoise)]">{s}</span>
          </label>
        ))}
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <label className="field"><span>Prénom</span><input className="input" name="firstName" autoComplete="given-name" aria-invalid={!!err("firstName")} />{err("firstName") && <small className="!text-[var(--color-erreur)]">{err("firstName")}</small>}</label>
        <label className="field"><span>Nom</span><input className="input" name="lastName" autoComplete="family-name" aria-invalid={!!err("lastName")} />{err("lastName") && <small className="!text-[var(--color-erreur)]">{err("lastName")}</small>}</label>
      </div>
      <label className="field"><span>E-mail</span><input className="input" name="email" type="email" autoComplete="email" aria-invalid={!!err("email")} />{err("email") && <small className="!text-[var(--color-erreur)]">{err("email")}</small>}</label>
      <label className="field"><span>Mot de passe</span><input className="input" name="password" type="password" autoComplete="new-password" aria-invalid={!!err("password")} /><small className={err("password") ? "!text-[var(--color-erreur)]" : ""}>{err("password") ?? "10 caractères minimum."}</small></label>
      <label className="flex gap-3 text-sm"><input type="checkbox" name="cgu" className="mt-1 accent-[var(--color-foret)]" /><span>J'accepte les <Link href="/conditions-generales" className="underline">conditions générales</Link> et la <Link href="/confidentialite" className="underline">politique de confidentialité</Link>.</span></label>
      {err("cgu") && <small className="text-[var(--color-erreur)]">{err("cgu")}</small>}
      <label className="flex gap-3 text-sm"><input type="checkbox" name="marketing" className="mt-1 accent-[var(--color-foret)]" /><span>J'accepte de recevoir les conseils et nouveautés IZIMMO (facultatif).</span></label>
      {state?.error && <p role="alert" className="notice notice-error">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Création…" : profile === "vendeur" ? "Créer mon assistant immobilier" : "Créer mon compte acheteur"}</button>
      {profile === "vendeur" && <p className="text-xs text-[var(--color-ardoise)]">Paiement en ligne non activé dans cette version : l'essai démarre sans moyen de paiement.</p>}
    </form>
  );
}
