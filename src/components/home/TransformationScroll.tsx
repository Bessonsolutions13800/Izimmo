"use client";
import { useEffect, useRef, useState } from "react";
import { Room, STAGES } from "./Room";
import { useReducedMotion } from "@/lib/useReducedMotion";

const NOTES = [
  "La pièce telle qu'elle est photographiée aujourd'hui.",
  "Cartons et objets personnels disparaissent : l'espace se lit enfin.",
  "Le mobilier existant est retiré virtuellement pour révéler les volumes.",
  "Murs et sols changent : chêne clair, teinte sauge, papier peint retiré.",
  "La cloison tombe et la pièce s'ouvre sur toute sa largeur.",
  "Un nouvel aménagement prend place, pièce par pièce.",
  "Le résultat, à angle de vue identique.",
];

export function TransformationScroll() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    let ctx: { revert(): void } | undefined;
    let cancelled = false;
    (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const el = root.current!;
      const q = (s: string) => el.querySelectorAll(`[data-layer="${s}"]`);
      ctx = gsap.context(() => {
        gsap.set([q("newSurfaces"), q("newFurniture"), q("light")], { opacity: 0 });
        gsap.set(el.querySelectorAll("[data-item]"), { opacity: 0, y: 30 });
        gsap.set(q("newFurniture"), { opacity: 1 });
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut", duration: 1 },
          scrollTrigger: {
            trigger: el, start: "top top", end: "+=3200", scrub: 0.6, pin: true,
            onUpdate: (self) => setActive(Math.min(6, Math.floor(self.progress * 7))),
          },
        });
        tl.to({}, { duration: 0.6 })
          .to(q("clutter"), { opacity: 0, y: 12 })
          .to(q("old"), { opacity: 0 })
          .to(q("newSurfaces"), { opacity: 1 })
          .to(q("partition"), { opacity: 0, x: 60 })
          .to(el.querySelectorAll("[data-item]"), { opacity: 1, y: 0, stagger: 0.18 })
          .to(q("light"), { opacity: 1 })
          .to({}, { duration: 0.6 });
      }, el);
    })();
    return () => { cancelled = true; ctx?.revert(); };
  }, [reduced]);

  return (
    <div ref={root} className="relative flex min-h-svh items-center bg-[var(--color-foret)] py-10 text-[var(--color-papier)]">
      <div className="wrap grid items-center gap-8 lg:grid-cols-[minmax(0,330px)_1fr] lg:gap-14">
        <div>
          <h2 className="display-l text-[var(--color-papier)]">Une pièce, sept étapes.</h2>
          <p className="mt-4 text-[var(--color-sauge-2)]">IZIMMO Studio montre ce qu'un bien peut devenir, sans jamais remplacer ses vraies photos.</p>
          <ol className="mt-8 hidden space-y-3 lg:block" aria-label="Étapes de la transformation">
            {STAGES.map((s, i) => (
              <li key={s} className={`flex gap-3 transition-opacity duration-300 ${reduced || i === active ? "opacity-100" : "opacity-40"}`} aria-current={i === active ? "step" : undefined}>
                <span className="font-[family-name:var(--font-display)] tabular-nums text-[var(--color-sauge)]">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{s}</span>
                  {i === active && !reduced && <span className="block text-sm text-[var(--color-sauge-2)]">{NOTES[i]}</span>}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-6 font-semibold lg:hidden" aria-live="polite">{active + 1}. {STAGES[active]}</p>
        </div>
        <figure>
          <div className="overflow-hidden rounded-[var(--radius-photo)] bg-[var(--color-casse)] shadow-[0_40px_80px_-30px_rgba(0,0,0,.5)]">
            <Room stage={reduced ? 6 : 0} idPrefix="scroll" className="block h-auto w-full" />
          </div>
          <figcaption className="mt-3 text-sm text-[var(--color-sauge)]">Illustration. Dans IZIMMO, chaque image modifiée est signalée et l'original reste consultable.</figcaption>
        </figure>
      </div>
    </div>
  );
}
