import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/biens", "/tarifs", "/vendre", "/acheter", "/pro", "/partenaires", "/studio", "/multidiffusion", "/fonctionnement", "/faq", "/guides", "/contact", "/mentions-legales", "/conditions-generales", "/confidentialite", "/cookies", "/sitemap.xml", "/robots.txt", "/manifest.webmanifest"];

test("toutes les pages publiques répondent", async ({ request }) => {
  for (const r of ROUTES) expect((await request.get(r)).status(), r).toBe(200);
  expect((await request.get("/page-inexistante")).status()).toBe(404);
});

test("le sitemap ne liste que des annonces publiées", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/annonce/");
  expect(xml).not.toContain("/espace");
});

test("une fiche d'annonce expose ses données structurées", async ({ page }) => {
  await page.goto("/biens");
  const href = await page.locator('a[href^="/annonce/"]').first().getAttribute("href");
  await page.goto(href!); // chargement complet, comme un robot d'indexation
  const ld = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(ld!)["@type"]).toBe("RealEstateListing");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", /\/annonce\//);
});

test("la recherche selon le potentiel élargit les résultats", async ({ page }) => {
  await page.goto("/biens?chambres=4&mode=actuel");
  const now = Number((await page.getByText(/^\d+ biens?$/).textContent())!.split(" ")[0]);
  await page.goto("/biens?chambres=4&mode=potentiel");
  const pot = Number((await page.getByText(/^\d+ biens?$/).textContent())!.split(" ")[0]);
  expect(pot).toBeGreaterThan(now);
});
