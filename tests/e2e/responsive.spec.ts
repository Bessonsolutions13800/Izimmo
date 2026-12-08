import { expect, test } from "@playwright/test";

test("accueil et annonce sans débordement horizontal sur mobile", async ({ page }) => {
  await page.goto("/biens");
  const listing = await page.locator('a[href^="/annonce/"]').first().getAttribute("href");
  for (const url of ["/", "/biens", "/tarifs", "/vendre", "/connexion", listing!]) {
    await page.goto(url);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, url).toBeLessThanOrEqual(1);
  }
});
