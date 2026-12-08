import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("un nouveau vendeur crée, estime et publie son bien", async ({ page }) => {
  await page.goto("/inscription?profil=vendeur");
  await page.fill("input[name=firstName]", "Nina");
  await page.fill("input[name=lastName]", "Test");
  await page.fill("input[name=email]", `nina.${Date.now()}@example.fr`);
  await page.fill("input[name=password]", "MotDePasse-solide-1");
  await page.check("input[name=cgu]");
  await page.click('button:has-text("Créer mon assistant immobilier")');
  await page.waitForURL(/biens\/nouveau/);
  await page.click('button:has-text("Commencer la saisie")');
  await page.waitForURL(/saisie\?etape=1/);
  const next = async () => { await page.click("button[value=next]"); await page.waitForLoadState("networkidle"); };
  await page.fill("input[name=postalCode]", "13500"); await page.fill("input[name=city]", "Martigues"); await next();
  await page.waitForURL(/etape=2/);
  await page.fill("input[name=livingArea]", "110"); await page.fill("input[name=rooms]", "5"); await page.fill("input[name=bedrooms]", "3"); await next();
  await page.waitForURL(/etape=3/);
  await page.selectOption("select[name=energyClass]", "C"); await next();
  await page.waitForURL(/etape=4/); await next();
  await page.waitForURL(/etape=5/); await page.click('a:has-text("Continuer")');
  await page.waitForURL(/etape=6/);
  await page.fill("input[name=askingPrice]", "420000"); await next();
  await page.waitForURL(/biens\/[a-z0-9]+$/);
  await page.click('button:has-text("Estimer mon bien")');
  await expect(page.getByText(/Valeur médiane/)).toBeVisible();
  await page.click('button:has-text("Générer une proposition")');
  await expect(page.locator("textarea[name=description]")).toBeVisible();
  await page.check("input[name=certify]");
  await page.click("button:has-text(\"Publier l'annonce\")");
  await expect(page.getByText("Votre annonce est en ligne")).toBeVisible();
});

test("le tableau de bord vendeur affiche les indicateurs", async ({ page }) => {
  await login(page, "vendeur@demo.izimmo.fr");
  await expect(page.getByRole("heading", { name: /Bonjour Claire/ })).toBeVisible();
  await expect(page.getByText("des réponses produites sans IA générative")).toBeVisible();
});
