/**
 * Pièce illustrée en perspective centrale. Toutes les étapes partagent exactement le même
 * angle de vue : seuls les calques changent. Utilisée par l'animation au scroll et le comparateur.
 *
 * Étapes : 0 initial · 1 désencombrement · 2 mobilier retiré · 3 revêtements · 4 réagencement · 5 nouveau mobilier · 6 résultat final
 */
const VP = { x: 600, y: 300 };
const BACK = { x1: 330, y1: 130, x2: 870, y2: 470 };

function floorLines(kind: "tiles" | "oak") {
  const paths: string[] = [];
  const n = kind === "tiles" ? 14 : 22;
  for (let i = 0; i <= n; i++) {
    const bx = -300 + (1800 / n) * i;
    const t = (BACK.y2 - VP.y) / (700 - VP.y);
    const tx = VP.x + (bx - VP.x) * t;
    paths.push(`M${tx.toFixed(1)} ${BACK.y2} L${bx.toFixed(1)} 700`);
  }
  if (kind === "tiles") {
    for (let k = 1; k < 7; k++) {
      const y = BACK.y2 + (700 - BACK.y2) * (1 - Math.pow(0.68, k));
      paths.push(`M0 ${y.toFixed(1)} L1200 ${y.toFixed(1)}`);
    }
  }
  return paths.join(" ");
}

export const STAGES = [
  "Pièce dans son état initial",
  "Désencombrement",
  "Suppression virtuelle du mobilier",
  "Changement des revêtements",
  "Réagencement",
  "Apparition du nouveau mobilier",
  "Résultat final",
] as const;

/** Opacité de chaque calque pour une étape donnée (rendu statique). */
export function layerOpacity(stage: number) {
  return {
    clutter: stage >= 1 ? 0 : 1,
    old: stage >= 2 ? 0 : 1,
    newSurfaces: stage >= 3 ? 1 : 0,
    partition: stage >= 4 ? 0 : 1,
    newFurniture: stage >= 5 ? 1 : 0,
    light: stage >= 6 ? 1 : 0,
  };
}

export function Room({ stage = 0, idPrefix = "r", className }: { stage?: number; idPrefix?: string; className?: string }) {
  const o = layerOpacity(stage);
  const id = (s: string) => `${idPrefix}-${s}`;
  const floorPoly = `0,700 1200,700 ${BACK.x2},${BACK.y2} ${BACK.x1},${BACK.y2}`;
  return (
    <svg viewBox="0 0 1200 700" className={className} role="img" aria-label={`Illustration de la pièce : ${STAGES[stage]}`}>
      <defs>
        <clipPath id={id("floor")}><polygon points={floorPoly} /></clipPath>
        <linearGradient id={id("win")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfe0e6" /><stop offset="1" stopColor="#eef3ee" /></linearGradient>
        <radialGradient id={id("glow")} cx="0.5" cy="0.35" r="0.7"><stop offset="0" stopColor="#fff6dc" stopOpacity=".55" /><stop offset="1" stopColor="#fff6dc" stopOpacity="0" /></radialGradient>
        <linearGradient id={id("oak")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c8a982" /><stop offset="1" stopColor="#b08d63" /></linearGradient>
      </defs>

      {/* Structure — identique à toutes les étapes */}
      <polygon points={`0,0 1200,0 ${BACK.x2},${BACK.y1} ${BACK.x1},${BACK.y1}`} fill="#efeee8" />
      <g data-layer="oldSurfaces">
        <polygon points={`0,0 ${BACK.x1},${BACK.y1} ${BACK.x1},${BACK.y2} 0,700`} fill="#cdbb8f" />
        <polygon points={`1200,0 ${BACK.x2},${BACK.y1} ${BACK.x2},${BACK.y2} 1200,700`} fill="#cdbb8f" />
        <rect x={BACK.x1} y={BACK.y1} width={BACK.x2 - BACK.x1} height={BACK.y2 - BACK.y1} fill="#d9c9a0" />
        <polygon points={floorPoly} fill="#b9b2a4" />
        <path d={floorLines("tiles")} stroke="#8f887a" strokeWidth="2" clipPath={`url(#${id("floor")})`} />
        {/* Papier peint daté */}
        <g opacity=".22" stroke="#8a7547" strokeWidth="3">
          {Array.from({ length: 12 }, (_, i) => <line key={i} x1={BACK.x1 + 22 + i * 45} y1={BACK.y1} x2={BACK.x1 + 22 + i * 45} y2={BACK.y2} />)}
        </g>
      </g>
      <g data-layer="newSurfaces" opacity={o.newSurfaces}>
        <polygon points={`0,0 ${BACK.x1},${BACK.y1} ${BACK.x1},${BACK.y2} 0,700`} fill="#e4e3dc" />
        <polygon points={`1200,0 ${BACK.x2},${BACK.y1} ${BACK.x2},${BACK.y2} 1200,700`} fill="#dfded6" />
        <rect x={BACK.x1} y={BACK.y1} width={BACK.x2 - BACK.x1} height={BACK.y2 - BACK.y1} fill="#c9d4c5" />
        <polygon points={floorPoly} fill={`url(#${id("oak")})`} />
        <path d={floorLines("oak")} stroke="#9c7b53" strokeWidth="1.6" opacity=".7" clipPath={`url(#${id("floor")})`} />
      </g>

      {/* Fenêtre */}
      <rect x="520" y="175" width="190" height="200" fill={`url(#${id("win")})`} stroke="#fbfbf8" strokeWidth="10" />
      <line x1="615" y1="175" x2="615" y2="375" stroke="#fbfbf8" strokeWidth="6" />
      <path d="M520 375 L470 470 L760 470 L710 375 Z" fill="#fff" opacity=".18" />

      {/* Cloison existante (supprimée lors du réagencement) */}
      <g data-layer="partition" opacity={o.partition}>
        <polygon points="1010,60 1090,25 1090,690 1010,635" fill="#bba979" />
        <polygon points="1010,60 1010,635 985,628 985,68" fill="#a8966a" />
      </g>

      {/* Ancien mobilier */}
      <g data-layer="old" opacity={o.old}>
        <rect x="350" y="350" width="150" height="120" rx="10" fill="#7a5a3e" />
        <rect x="340" y="330" width="170" height="50" rx="14" fill="#8b6a4b" />
        <rect x="335" y="370" width="30" height="100" rx="8" fill="#6c4e35" />
        <rect x="485" y="370" width="30" height="100" rx="8" fill="#6c4e35" />
        <rect x="760" y="210" width="95" height="260" fill="#5b4330" />
        <rect x="770" y="225" width="75" height="110" fill="#6d523c" />
        <rect x="770" y="345" width="75" height="110" fill="#6d523c" />
        <ellipse cx="610" cy="560" rx="150" ry="34" fill="#6f5139" />
        <rect x="600" y="560" width="20" height="90" fill="#5b4330" />
        <rect x="430" y="520" width="18" height="120" fill="#5b4330" /><rect x="410" y="510" width="60" height="18" fill="#6f5139" />
        <rect x="772" y="520" width="18" height="120" fill="#5b4330" /><rect x="752" y="510" width="60" height="18" fill="#6f5139" />
      </g>

      {/* Encombrement */}
      <g data-layer="clutter" opacity={o.clutter}>
        <rect x="120" y="560" width="120" height="90" fill="#b5895a" /><rect x="150" y="500" width="90" height="62" fill="#c49a6b" />
        <rect x="910" y="580" width="140" height="80" fill="#b5895a" /><rect x="935" y="540" width="80" height="42" fill="#a57b4e" />
        <path d="M640 520 q40 -40 90 -6 q30 20 -10 40 q-50 18 -80 -34z" fill="#8c8fa3" />
        <rect x="520" y="300" width="40" height="22" fill="#d24f3b" opacity=".8" /><rect x="565" y="296" width="30" height="26" fill="#4b6fa5" opacity=".8" />
        <rect x="260" y="610" width="70" height="40" rx="6" fill="#596c74" />
        <circle cx="880" cy="640" r="18" fill="#c9b237" />
      </g>

      {/* Nouveau mobilier */}
      <g data-layer="newFurniture" opacity={o.newFurniture}>
        <g data-item><rect x="400" y="275" width="120" height="85" fill="#fbfbf8" stroke="#2a2d2b" strokeWidth="5" /><rect x="420" y="292" width="80" height="51" fill="#93a88f" /><circle cx="470" cy="312" r="12" fill="#d8cfc0" /></g>
        <g data-item><ellipse cx="600" cy="585" rx="270" ry="62" fill="#ebe6dc" /><ellipse cx="600" cy="585" rx="230" ry="48" fill="none" stroke="#d8cfc0" strokeWidth="4" /></g>
        <g data-item>
          <rect x="390" y="400" width="300" height="78" rx="18" fill="#1e3b2f" />
          <rect x="380" y="372" width="320" height="52" rx="20" fill="#2c5242" />
          <rect x="405" y="478" width="10" height="22" fill="#2a2d2b" /><rect x="665" y="478" width="10" height="22" fill="#2a2d2b" />
          <rect x="420" y="392" width="56" height="38" rx="10" fill="#d8cfc0" /><rect x="610" y="392" width="56" height="38" rx="10" fill="#93a88f" />
        </g>
        <g data-item><rect x="525" y="540" width="150" height="16" rx="8" fill="#c8a982" /><rect x="545" y="556" width="8" height="40" fill="#2a2d2b" /><rect x="647" y="556" width="8" height="40" fill="#2a2d2b" /><circle cx="585" cy="532" r="9" fill="#93a88f" /></g>
        <g data-item><path d="M300 640 V300 q0 -60 70 -70" fill="none" stroke="#2a2d2b" strokeWidth="6" strokeLinecap="round" /><path d="M350 228 h50 l-12 28 h-26z" fill="#2a2d2b" /><ellipse cx="300" cy="645" rx="38" ry="8" fill="#2a2d2b" /></g>
        <g data-item><rect x="770" y="420" width="70" height="60" rx="6" fill="#c8a982" /><path d="M805 420 q-60 -80 -20 -160 q18 60 20 0 q30 50 10 80 q50 -40 40 30 q-20 40 -50 50z" fill="#2c5242" /></g>
        <g data-item><rect x="1030" y="250" width="150" height="10" fill="#c8a982" /><rect x="1030" y="340" width="150" height="10" fill="#c8a982" /><rect x="1050" y="220" width="20" height="30" fill="#93a88f" /><rect x="1080" y="225" width="14" height="25" fill="#d8cfc0" /><rect x="1120" y="305" width="40" height="35" fill="#1e3b2f" /></g>
      </g>

      {/* Lumière finale */}
      <rect data-layer="light" opacity={o.light} x="0" y="0" width="1200" height="700" fill={`url(#${id("glow")})`} />
    </svg>
  );
}
