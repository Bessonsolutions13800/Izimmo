import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("l'espace connecté exige une session", async ({ page }) => {
  await page.goto("/espace/vendeur");
  await expect(page).toHaveURL(/\/connexion\?next=%2Fespace%2Fvendeur/);
});

test("un acheteur n'accède pas à l'espace vendeur", async ({ page }) => {
  await login(page, "acheteur@demo.izimmo.fr");
  await page.goto("/espace/vendeur");
  await expect(page).toHaveURL(/\/espace\/acheteur/);
});

test("un vendeur ne voit pas le bien d'un autre vendeur", async ({ page, browser }) => {
  // On récupère l'identifiant d'un bien du second vendeur…
  const other = await browser.newPage();
  await login(other, "vendeur2@demo.izimmo.fr");
  await other.goto("/espace/vendeur/biens");
  const href = await other.locator('a[href^="/espace/vendeur/biens/c"]').first().getAttribute("href");
  await other.close();
  // …puis le premier vendeur tente d'y accéder : 404, pas de fuite d'information.
  await login(page, "vendeur@demo.izimmo.fr");
  // Le streaming de l'espace connecté peut renvoyer un statut 200 : on vérifie le contenu servi.
  await page.goto(href!);
  await expect(page.getByRole("heading", { name: /n'existe pas/ })).toBeVisible();
  await expect(page.getByText("Martigues")).toHaveCount(0);
});

test("mauvais mot de passe : message neutre", async ({ page }) => {
  await page.goto("/connexion");
  await page.fill("input[name=email]", "vendeur@demo.izimmo.fr");
  await page.fill("input[name=password]", "mauvais-mot-de-passe");
  await page.click('button:has-text("Se connecter")');
  await expect(page.locator("form [role=alert]")).toHaveText("E-mail ou mot de passe incorrect.");
});
