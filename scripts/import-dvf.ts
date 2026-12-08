/**
 * Import des « Demandes de valeurs foncières » géolocalisées (data.gouv.fr, licence ouverte).
 * Fichier attendu : CSV geo-dvf par commune ou département, par ex.
 *   https://files.data.gouv.fr/geo-dvf/latest/csv/2025/communes/13/13047.csv
 * Usage : pnpm dvf:import chemin/vers/fichier.csv
 * Seules les ventes de maisons et d'appartements avec surface bâtie sont retenues.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

function parseCsv(text: string) {
  const [head, ...lines] = text.split(/\r?\n/).filter(Boolean);
  const cols = head.split(",");
  return lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [cols[i], v.replace(/^"|"$/g, "")])));
}

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Indiquez le chemin du fichier CSV geo-dvf.");
  const rows = parseCsv(readFileSync(file, "utf8"));
  const seen = new Set<string>();
  const data = rows
    .filter((r) => r.nature_mutation === "Vente" && ["Maison", "Appartement"].includes(r.type_local) && +r.surface_reelle_bati > 9 && +r.valeur_fonciere > 10000)
    .filter((r) => (seen.has(r.id_mutation) ? false : (seen.add(r.id_mutation), true))) // une mutation multi-lots compterait plusieurs fois
    .map((r) => ({
      source: "DVF (data.gouv.fr)", mutationAt: new Date(r.date_mutation), price: Math.round(+r.valeur_fonciere),
      livingArea: +r.surface_reelle_bati, rooms: +r.nombre_pieces_principales || null,
      type: r.type_local === "Maison" ? ("HOUSE" as const) : ("APARTMENT" as const),
      postalCode: r.code_postal, city: r.nom_commune, latitude: +r.latitude || null, longitude: +r.longitude || null,
    }));
  const res = await db.dvfTransaction.createMany({ data });
  console.log(`${res.count} mutations importées depuis ${file}.`);
}
main().finally(() => db.$disconnect());
