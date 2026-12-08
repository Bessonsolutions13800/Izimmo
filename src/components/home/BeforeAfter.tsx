"use client";
import { useId, useState, type ReactNode } from "react";

/** Comparateur avant/après accessible (curseur clavier + pointeur). */
export function BeforeAfter({ before, after, labelBefore = "Avant", labelAfter = "Après" }: { before: ReactNode; after: ReactNode; labelBefore?: string; labelAfter?: string }) {
  const [pos, setPos] = useState(50);
  const id = useId();
  return (
    <div className="relative select-none overflow-hidden rounded-[var(--radius-photo)]">
      <div aria-hidden>{after}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} aria-hidden>{before}</div>
      <div className="pointer-events-none absolute inset-y-0 w-[3px] bg-[var(--color-papier)]" style={{ left: `calc(${pos}% - 1.5px)` }}>
        <span className="absolute top-1/2 left-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--color-papier)] text-[var(--color-foret)] shadow-lg">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden><path d="M7 5 2 10l5 5M13 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </div>
      <span className="chip chip-mineral absolute top-3 left-3">{labelBefore}</span>
      <span className="chip absolute top-3 right-3">{labelAfter}</span>
      <label htmlFor={id} className="sr-only">Comparer avant et après</label>
      <input id={id} type="range" min={0} max={100} value={pos} onChange={(e) => setPos(+e.target.value)} className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
    </div>
  );
}
