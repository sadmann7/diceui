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

    const skeletons = page.locator(
      '[role="tabpanel"] > div > [data-slot="skeleton"]',
    );
    // A demo may start observing the viewport only after hydration.
    await expect
      .poll(
        () =>
          skeletons.evaluateAll((elements) => {
            elements[0]?.scrollIntoView({
              block: "center",
              behavior: "instant",
            });
            return elements.length;
          }),
        { intervals: [50], timeout: 30_000 },
      )
      .toBe(0);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    // Slide thumbnails and virtualized rows mount after the preview itself.
    await expect(
      page.locator(
        '[data-slot="presentation"]:not(:has([data-slot="presentation-thumbnail-item"])), [data-slot="data-grid-rows"]:empty',
      ),
    ).toHaveCount(0);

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
