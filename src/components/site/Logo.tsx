import Link from "next/link";

/** Monogramme : un toit dont la pente forme le « i » d'IZIMMO. */
export function Logo({ tone = "foret" }: { tone?: "foret" | "papier" }) {
  const color = tone === "foret" ? "var(--color-foret)" : "var(--color-papier)";
  return (
    <Link href="/" className="inline-flex items-center gap-2" aria-label="IZIMMO, accueil" style={{ color }}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <path d="M3 15 16 4l13 11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="14" y="16" width="4" height="12" rx="1.2" fill="currentColor" />
        <circle cx="16" cy="11.5" r="2.1" fill="var(--color-sauge)" />
      </svg>
      <span className="font-[family-name:var(--font-display)] text-[1.45rem] font-bold tracking-[-0.04em]">izimmo</span>
    </Link>
  );
}
