import Image from "next/image";
import Link from "next/link";
import { formatArea, formatEur } from "@/lib/format";

export type CardData = { slug: string; title: string; city: string; price: number | null; area: number | null; bedrooms: number | null; image?: string; imageAlt?: string | null; potential?: string | null; score?: { current: number; potential: number } };

export function ListingCard({ d }: { d: CardData }) {
  return (
    <Link href={`/annonce/${d.slug}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-photo)] bg-[var(--color-mineral-2)]">
        {d.image && <Image src={d.image} alt={d.imageAlt ?? d.title} fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-700 ease-[var(--ease-archi)] group-hover:scale-[1.03]" />}
        {d.score && <span className="absolute right-3 top-3 rounded-full bg-[var(--color-papier)] px-3 py-1 text-sm font-semibold text-[var(--color-foret)]">{d.score.current === d.score.potential ? `${d.score.current} % compatible` : `${d.score.current} → ${d.score.potential} % avec travaux`}</span>}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold leading-snug group-hover:underline underline-offset-4">{d.title}</p>
          <p className="text-sm text-[var(--color-ardoise)]">{d.city}, {formatArea(d.area)}, {d.bedrooms ?? "—"} ch.</p>
          {d.potential && <p className="mt-1 text-sm text-[var(--color-foret)]">{d.potential}</p>}
        </div>
        <p className="shrink-0 font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--color-foret)]">{formatEur(d.price)}</p>
      </div>
    </Link>
  );
}
