import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readdirSync } from "node:fs";
import path from "node:path";

const contentDir = path.join(import.meta.dirname, "../content/docs");

const pages = ["components", "utilities"].flatMap((section) =>
  ["radix", "base", "ui-sdk"].flatMap((base) => {
    let files: string[];
    try {
      files = readdirSync(path.join(contentDir, section, base));
    } catch {
      return [];
    }
    return files
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => `/docs/${section}/${base}/${file.replace(/\.mdx$/, "")}`);
  }),
);

for (const url of pages) {
  test(`buttons have an accessible name on ${url}`, async ({ page }) => {
    await page.goto(url);

    // Demos mount when they scroll into view.
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y <= height; y += 600) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(100);
    }
    await expect(
      page.locator('[role="tabpanel"] > div > [data-slot="skeleton"]'),
    ).toHaveCount(0, { timeout: 30_000 });

    const results = await new AxeBuilder({ page })
      .withRules(["button-name"])
      .exclude("iframe")
      .analyze();

    const unnamed = results.violations.flatMap((violation) =>
      violation.nodes.map((node) => node.html),
    );
    expect(unnamed).toEqual([]);
  });
}
