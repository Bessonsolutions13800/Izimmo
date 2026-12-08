/**
 * Embedding local, gratuit et déterministe (« hashing trick » sur mots et trigrammes).
 * Suffisant pour rapprocher des reformulations courtes en français ; remplaçable
 * par un modèle d'embeddings via l'abstraction fournisseurs (voir AI_ROUTING.md).
 */
import { normalize } from "./intents";

export const EMBEDDING_DIM = 256;

const STOPWORDS = new Set(
  "le la les un une des de du d l a au aux et ou est il elle y en ce cette ces quel quelle quels quelles est-ce que qui quoi pour par sur dans avec vous je on t il-y a-t-il ya bien maison appartement".split(" "),
);

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function embed(text: string): number[] {
  const v = new Array<number>(EMBEDDING_DIM).fill(0);
  const words = normalize(text).split(" ").filter((w) => w.length > 1 && !STOPWORDS.has(w));
  for (const w of words) {
    const stem = w.length > 5 ? w.slice(0, 5) : w;
    v[hash("w:" + stem) % EMBEDDING_DIM] += 2;
    const padded = `_${w}_`;
    for (let i = 0; i < padded.length - 2; i++) v[hash("t:" + padded.slice(i, i + 3)) % EMBEDDING_DIM] += 0.5;
  }
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => +(x / norm).toFixed(5));
}

export function cosine(a: number[], b: number[]) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export const toPgVector = (v: number[]) => `[${v.join(",")}]`;
