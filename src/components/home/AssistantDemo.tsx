"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

type Line = { from: "buyer" | "bot"; text: string; source?: string };
const SCRIPT: Line[] = [
  { from: "buyer", text: "Bonjour, quelle est la taxe foncière ?" },
  { from: "bot", text: "La taxe foncière annuelle de ce bien est de 1 450 €.", source: "Donnée du bien" },
  { from: "buyer", text: "Je cherche quatre chambres, il n'y en a que trois ?" },
  { from: "bot", text: "Le garage de 18 m² peut devenir une quatrième chambre : 18 000 à 28 000 € indicatifs, sous réserve d'une déclaration préalable.", source: "Potentiel étudié" },
  { from: "buyer", text: "Intéressant. Je peux visiter samedi ?" },
  { from: "bot", text: "Avec plaisir. Où en est votre financement ?", source: "Qualification" },
  { from: "buyer", text: "Accord de principe obtenu." },
  { from: "bot", text: "Merci. Samedi, il reste 10 h 30 ou 14 h. Lequel vous convient ?", source: "Agenda du vendeur" },
  { from: "buyer", text: "14 h, parfait." },
  { from: "bot", text: "C'est réservé. Le vendeur reçoit votre fiche de visite : projet, budget déclaré et questions posées.", source: "Fiche de visite" },
];

export function AssistantDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [animated, setCount] = useState(0);
  const reduced = useReducedMotion();
  const count = reduced ? SCRIPT.length : animated;
  useEffect(() => {
    if (reduced) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer) {
        timer = setInterval(() => setCount((c) => { if (c >= SCRIPT.length) { clearInterval(timer); return c; } return c + 1; }), 1100);
      }
    }, { threshold: 0.4 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); if (timer) clearInterval(timer); };
  }, [reduced]);
  return (
    <div ref={ref} className="panel mx-auto flex h-[560px] max-w-md flex-col overflow-hidden shadow-[0_30px_60px_-35px_rgba(30,59,47,.5)]">
      <div className="flex items-center gap-3 border-b border-[var(--color-mineral-2)] px-5 py-4">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--color-sauge)] font-[family-name:var(--font-display)] font-bold text-[var(--color-foret)]">C</span>
        <div>
          <p className="font-semibold leading-tight">Camille</p>
          <p className="text-xs text-[var(--color-ardoise)]">Assistant numérique du vendeur, maison à Istres</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 overflow-hidden p-4" aria-live="polite">
        {SCRIPT.slice(Math.max(0, count - 7), count).map((l, i) => (
          <div key={count - 7 + i} className={`max-w-[85%] animate-[rise_.35s_var(--ease-archi)] ${l.from === "buyer" ? "self-end" : "self-start"}`}>
            <p className={`rounded-2xl px-4 py-2.5 text-[.93rem] leading-snug ${l.from === "buyer" ? "rounded-br-md bg-[var(--color-foret)] text-[var(--color-papier)]" : "rounded-bl-md bg-[var(--color-mineral-2)]"}`}>{l.text}</p>
            {l.source && <p className="mt-1 pl-2 text-[.72rem] text-[var(--color-ardoise)]">{l.source}, sans IA générative</p>}
          </div>
        ))}
      </div>
      <style>{`@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}
