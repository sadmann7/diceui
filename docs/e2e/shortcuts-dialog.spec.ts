import { expect, type Locator, type Page, test } from "@playwright/test";

const STYLES = ["vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];

// Playwright hides scrollbars, so they'd take up no space.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

async function openDialog(page: Page, base: string, trigger: RegExp) {
  await page.goto(`/docs/components/${base}/shortcuts-dialog`);
  const button = page.getByRole("button", { name: trigger });
  const dialog = page.getByRole("dialog", { name: /shortcuts$/ });
  await expect(async () => {
    await button.click({ timeout: 1000 });
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  return dialog;
}

async function setStyle(page: Page, style: string) {
  await page.evaluate((style) => {
    document.body.className = document.body.className.replace(
      /\bstyle-[\w-]+/,
      `style-${style}`,
    );
  }, style);
}

async function getLayout(dialog: Locator) {
  return dialog.evaluate(async (element) => {
    await Promise.all(
      element.getAnimations({ subtree: true }).map((item) => item.finished),
    );
    const getSlot = (slot: string) => [
      ...element.querySelectorAll(`[data-slot="shortcuts-dialog-${slot}"]`),
    ];
    const getRect = (target: Element | undefined) => {
      const rect = target?.getBoundingClientRect();
      return rect && [rect.x, rect.y, rect.width, rect.height];
    };
    const row = getSlot("item").find((item) => item.checkVisibility());
    return {
      search: getRect(getSlot("input-wrapper")[0]),
      filters: getSlot("filter-item").map(getRect),
      list: getRect(getSlot("list")[0]),
      row: getRect(row),
    };
  });
}

for (const base of ["radix", "base", "ui-sdk"]) {
  for (const width of [390, 1280]) {
    test.describe(`${base} shortcuts dialog at ${width}px`, () => {
      test.use({ viewport: { width, height: 640 } });

      test("leaves the same space around a list without headings", async ({
        page,
      }) => {
        const dialog = await openDialog(page, base, /^Mail shortcuts/);
        for (const style of STYLES) {
          await setStyle(page, style);
          const { list, row } = await getLayout(dialog);
          if (!list || !row) throw new Error("No list");
          expect.soft(row[1] - list[1], style).toBe(row[0] - list[0]);
        }
      });

      for (const trigger of [/^Keyboard shortcuts/, /^Customize shortcuts/]) {
        test(`stays in place when the filter changes in ${trigger}`, async ({
          page,
        }) => {
          const dialog = await openDialog(page, base, trigger);
          const filters = dialog
            .getByRole("group", { name: "Show" })
            .getByRole("button");
          const count = await filters.count();
          expect(count).toBeGreaterThan(2);

          for (const style of STYLES) {
            await setStyle(page, style);
            await filters.first().click();
            const layout = await getLayout(dialog);
            for (let index = 1; index < count; index++) {
              await filters.nth(index).click();
              expect
                .soft(await getLayout(dialog), `${style}, filter ${index}`)
                .toEqual(layout);
            }
          }
        });
      }
    });
  }
}
