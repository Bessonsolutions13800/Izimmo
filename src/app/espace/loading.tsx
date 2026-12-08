export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Chargement" className="grid gap-4">
      <div className="skeleton h-10 w-64" /><div className="skeleton h-24 w-full" /><div className="grid gap-4 sm:grid-cols-3"><div className="skeleton h-40" /><div className="skeleton h-40" /><div className="skeleton h-40" /></div>
    </div>
  );
}
