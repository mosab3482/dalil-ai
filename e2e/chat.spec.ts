import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("chat", () => {
  test("answers a suggested question and opens the cited source", async ({ page }) => {
    await page.goto("/?lang=en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    await page.getByRole("main").getByRole("button", { name: "Is there a free trial?" }).click();

    const answer = page.getByRole("article").last();
    await expect(answer.getByRole("region", { name: "Sources" })).toBeVisible();
    await expect(answer).toContainText("14");

    await answer.getByRole("button", { name: /^Sources 1:/ }).click();
    await expect(
      page.getByRole("complementary", { name: "Knowledge base" }).getByRole("heading", { name: "Do you offer a free trial?" }),
    ).toBeVisible();
  });

  test("answers both parts of an Arabic question in a right-to-left layout", async ({ page }) => {
    await page.goto("/?lang=ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

    await page.getByLabel("سؤالك").fill("كم سعر فايبر 300 وكم يستغرق التركيب؟");
    await page.getByLabel("سؤالك").press("Enter");

    const answer = page.getByRole("article").last();
    const sources = answer.getByRole("region", { name: "المصادر" });
    await expect(sources.getByRole("listitem")).toHaveCount(2);
    await expect(answer).toContainText("95 دولاراً");
    await expect(answer.locator("[lang=ar]").first()).toBeVisible();
  });

  test("keeps the conversation after a reload", async ({ page }) => {
    await page.goto("/?lang=en");
    const main = page.getByRole("main");
    await main.getByRole("button", { name: "Can I pay in Sudanese pounds?" }).click();
    await expect(main.getByRole("article").last().getByRole("region", { name: "Sources" })).toBeVisible();

    await page.reload();
    await expect(main.getByRole("paragraph").filter({ hasText: "Can I pay in Sudanese pounds?" })).toBeVisible();
    await expect(main.getByRole("article")).toHaveCount(1);
  });

  test("switches language even when the address pins one", async ({ page }) => {
    await page.goto("/?lang=en");
    await page.getByRole("button", { name: "Switch to Arabic" }).click();
    await expect(page).toHaveURL(/lang=ar/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });
});

test.describe("accessibility", () => {
  for (const lang of ["en", "ar"] as const) {
    test(`has no axe violations (${lang})`, async ({ page }) => {
      await page.goto(`/?lang=${lang}`);
      await page.getByRole("main").waitFor();
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
});
