"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap grid min-h-[60svh] content-center gap-5 py-16">
      <h1 className="display-m">Une erreur est survenue pendant le chargement.</h1>
      <p className="lead">Vos données n'ont pas été modifiées. Réessayez ; si le problème persiste, contactez le support.</p>
      <div><button onClick={reset} className="btn btn-primary">Réessayer</button></div>
    </main>
  );
}
