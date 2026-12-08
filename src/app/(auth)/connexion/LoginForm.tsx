"use client";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="mt-8 grid gap-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field"><span>E-mail</span><input className="input" name="email" type="email" autoComplete="email" required /></label>
      <label className="field"><span>Mot de passe</span><input className="input" name="password" type="password" autoComplete="current-password" required /></label>
      {state?.error && <p role="alert" className="notice notice-error">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}
