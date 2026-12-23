import { expect, type Locator, type Page, test } from "@playwright/test";

const STYLES = ["vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];

const WIDTHS = [1280, 390];

const FILTERS = '[aria-label="Show"] button';

// Playwright hides scrollbars, so they'd take up no space.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

async function openDialog(page: Page, sectionId: string | null, name: string) {
  // A demo mounts once it's near the viewport.
  if (sectionId) {
    await page.locator(`#${sectionId}`).evaluate((element) => {
      element.scrollIntoView({ behavior: "instant" });
    });
  }
  const dialog = page.getByRole("dialog");
  await expect(async () => {
    if (!(await dialog.isVisible())) {
      await page.getByRole("button", { name }).click({ timeout: 1000 });
    }
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  return dialog;
}

async function getLayout(dialog: Locator) {
  return dialog.evaluate(async (element, filters) => {
    await Promise.all(
      element.getAnimations({ subtree: true }).map((item) => item.finished),
    );
    const getSlot = (slot: string) => [
      ...element.querySelectorAll(`[data-slot="shortcuts-dialog-${slot}"]`),
    ];
    const getRect = (target: Element | undefined) => {
      if (!target) return null;
      const { x, y, width, height } = target.getBoundingClientRect();
      return { x, y, width, height };
    };
    const row = getSlot("item").find((item) => item.checkVisibility());
    return {
      search: getRect(getSlot("input-wrapper")[0]),
      filters: [...element.querySelectorAll(filters)].map(getRect),
      list: getRect(getSlot("list")[0]),
      row: getRect(row),
    };
  }, FILTERS);
}

for (const base of ["radix", "base", "ui-sdk"]) {
  for (const style of STYLES) {
    test.describe(`${base} shortcuts dialog in ${style}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.addInitScript((style) => {
          localStorage.setItem("diceui-style", style);
        }, style);
        await page.goto(`/docs/components/${base}/shortcuts-dialog`);
        await expect(
          page
            .getByRole("button", { name: new RegExp(`^Style: ${style}$`, "i") })
            .first(),
        ).toBeVisible();
      });

      test("stays in place when the filter changes", async ({ page }) => {
        for (const [sectionId, name] of [
          [null, "Keyboard shortcuts"],
          ["changing-keys", "Customize shortcuts"],
        ] as const) {
          const dialog = await openDialog(page, sectionId, name);
          const filters = dialog.locator(FILTERS);
          for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: 640 });
            await filters.first().click();
            const layout = await getLayout(dialog);
            expect(layout.filters.length).toBeGreaterThan(2);
            for (let index = 1; index < layout.filters.length; index++) {
              await filters.nth(index).click();
              expect
                .soft(await getLayout(dialog), `${name}, ${width}px, ${index}`)
                .toEqual(layout);
            }
          }
          await page.keyboard.press("Escape");
          await expect(dialog).toBeHidden();
        }
      });

      test("spaces a list without headings evenly", async ({ page }) => {
        const dialog = await openDialog(
          page,
          "without-groups",
          "Mail shortcuts",
        );
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 640 });
          const { list, row } = await getLayout(dialog);
          if (!list || !row) throw new Error("No list");
          expect.soft(row.y - list.y, `${width}px`).toBe(row.x - list.x);
        }
      });
    });
  }
}
