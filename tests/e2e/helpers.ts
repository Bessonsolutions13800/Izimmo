import type { Page } from "@playwright/test";
export const PASSWORD = "Demo-izimmo-2026";
export async function login(page: Page, email: string) {
  await page.goto("/connexion");
  await page.fill("input[name=email]", email);
  await page.fill("input[name=password]", PASSWORD);
  await page.click('button:has-text("Se connecter")');
  await page.waitForURL(/\/espace/);
}
export async function ask(page: Page, q: string) {
  const bot = page.locator("#assistant .space-y-3 > div.justify-start p");
  const before = await bot.count();
  await page.fill("#chat-input", q);
  await page.click('#assistant button:has-text("Envoyer")');
  await page.waitForFunction((n) => document.querySelectorAll("#assistant .space-y-3 > div.justify-start p").length > n, before);
  return (await bot.allInnerTexts()).at(-1) ?? "";
}
