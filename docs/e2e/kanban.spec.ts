import { expect, type Page, test } from "@playwright/test";

const ITEM_TITLE = "Add keyboard shortcuts to the command menu";

async function openDemo(page: Page, base: string) {
  await page.goto(`/docs/components/${base}/kanban`);
  const columns = page
    .locator('[data-slot="kanban-board"]')
    .first()
    .locator('[data-slot="kanban-column"]');
  const item = columns
    .locator('[data-slot="kanban-item"]')
    .filter({ hasText: ITEM_TITLE });
  await expect(item).toBeVisible();
  // dnd-kit adds the element that describes an item after hydration.
  const descriptionId = await item.getAttribute("aria-describedby");
  await expect(page.locator(`[id="${descriptionId}"]`)).toBeAttached();
  return { columns, item };
}

for (const base of ["radix", "base", "ui-sdk"]) {
  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test.describe(`${base} kanban with ${reducedMotion} motion`, () => {
      test.use({ contextOptions: { reducedMotion } });

      const isReduced = reducedMotion === "reduce";

      test("drops the item", async ({ page }) => {
        const { columns, item } = await openDemo(page, base);
        await item.evaluate((element) =>
          element.scrollIntoView({ block: "center" }),
        );
        await page.evaluate(() => {
          const animate = Element.prototype.animate;
          Element.prototype.animate = function (...args) {
            document.body.dataset.animated = "";
            return animate.apply(this, args);
          };
        });

        const target = await columns
          .nth(1)
          .locator('[data-slot="kanban-item"]')
          .first()
          .boundingBox();
        if (!target) throw new Error("No target item");
        await item.hover();
        await page.mouse.down();
        await page.mouse.move(
          target.x + target.width / 2,
          target.y + target.height / 2,
          { steps: 12 },
        );
        await expect(columns.nth(1)).toContainText(ITEM_TITLE);
        await page.mouse.up();

        await expect(page.locator("[data-dragging]")).toHaveCount(0);
        await expect(columns.nth(1)).toContainText(ITEM_TITLE);
        await expect(page.locator("body[data-animated]")).toHaveCount(
          isReduced ? 0 : 1,
        );
      });

      test("scrolls with the keyboard", async ({ page }) => {
        const { item } = await openDemo(page, base);
        await item.evaluate((element) =>
          element.scrollIntoView({ block: "end" }),
        );
        await page.evaluate(() => {
          const scrollTo = Element.prototype.scrollTo;
          Element.prototype.scrollTo = function (options) {
            if (typeof options === "object") {
              document.body.dataset.scrollBehavior = options.behavior;
            }
            return Reflect.apply(scrollTo, this, [options]);
          };
        });

        await item.press("Space");
        await expect(page.locator("[data-dragging]").first()).toBeVisible();
        await expect(async () => {
          await page.keyboard.press("ArrowDown");
          await expect(page.locator("body")).toHaveAttribute(
            "data-scroll-behavior",
            isReduced ? "instant" : "smooth",
            { timeout: 500 },
          );
        }).toPass({ timeout: 5000 });
      });
    });
  }
}
