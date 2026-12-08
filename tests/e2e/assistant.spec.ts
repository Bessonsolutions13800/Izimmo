import { expect, test } from "@playwright/test";
import { ask } from "./helpers";

test("un acheteur obtient des réponses, se qualifie et réserve une visite", async ({ page }) => {
  await page.goto("/biens?ville=Martigues");
  await page.locator('a[href^="/annonce/"]').first().click();
  await page.waitForURL(/annonce/);
  await page.waitForLoadState("networkidle");
  expect(await ask(page, "Quel est le DPE ?")).toMatch(/DPE du bien est classé/);
  expect(await ask(page, "Le prix est-il négociable ?")).toMatch(/ne peux pas négocier/);
  expect(await ask(page, "Je souhaite visiter")).toMatch(/budget/);
  await ask(page, "650 000 €");
  await ask(page, "Achat comptant");
  await ask(page, "Dès que possible");
  await ask(page, "Non");
  await ask(page, "Paul Test");
  expect(await ask(page, `paul.${Date.now()}@example.fr`)).toMatch(/créneaux/);
  await page.locator("#assistant button[aria-pressed]").first().click();
  await page.getByRole("button", { name: /^Réserver le/ }).click();
  await expect(page.locator("#assistant").getByText(/Demande envoyée|Visite confirmée/).first()).toBeVisible();
});
