import { expect, type Page, test } from "@playwright/test";

async function openDemo(page: Page, base: string) {
  await page.goto(`/docs/components/${base}/sortable`);
  const row = page.getByRole("row", { name: "The 900" });
  await row.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await expect(row).toBeInViewport();
  return {
    row,
    rows: row.locator("..").getByRole("row"),
    handle: row.getByRole("button", { name: "Reorder The 900" }),
  };
}

for (const base of ["radix", "base", "ui-sdk"]) {
  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test.describe(`${base} sortable with ${reducedMotion} motion`, () => {
      test.use({ contextOptions: { reducedMotion } });

      const isReduced = reducedMotion === "reduce";

      test("drops the item", async ({ page }) => {
        const { row, rows, handle } = await openDemo(page, base);
        await page.evaluate(() => {
          const animate = Element.prototype.animate;
          Element.prototype.animate = function (...args) {
            document.body.dataset.animated = "";
            return animate.apply(this, args);
          };
        });

        const box = await row.boundingBox();
        if (!box) throw new Error("No row");
        await handle.hover();
        await page.mouse.down();
        await page.mouse.move(box.x + 30, box.y + box.height * 1.8, {
          steps: 12,
        });
        await page.mouse.up();

        await expect(rows.nth(1)).toContainText("The 900");
        await expect(page.locator("body[data-animated]")).toHaveCount(
          isReduced ? 0 : 1,
        );
      });

      test("scrolls to the item moved with the keyboard", async ({ page }) => {
        const { rows, handle } = await openDemo(page, base);
        await page.evaluate(() => {
          const scrollTo = Element.prototype.scrollTo;
          Element.prototype.scrollTo = function (options) {
            if (typeof options === "object") {
              document.body.dataset.scrollBehavior = options.behavior;
            }
            return scrollTo.call(this, options as ScrollToOptions);
          };
        });

        await handle.press("Space");
        await expect(page.locator("[data-dragging]").first()).toBeVisible();
        await page.keyboard.press("ArrowDown");
        await expect(page.locator("body")).toHaveAttribute(
          "data-scroll-behavior",
          isReduced ? "auto" : "smooth",
        );
        await expect(
          page.getByText("The 900, position 2 of 4."),
        ).toBeAttached();
        await page.keyboard.press("Space");
        await expect(rows.nth(1)).toContainText("The 900");
      });
    });
  }
}
