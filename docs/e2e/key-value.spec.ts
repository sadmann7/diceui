import { expect, test } from "@playwright/test";

const BASES = ["radix", "base"] as const;
const VIEWPORTS = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
] as const;
const VALUES = {
  words:
    "a long value with spaces that runs well past the width of the value input",
  token: `sk_live_${"x".repeat(120)}`,
} as const;

for (const base of BASES) {
  for (const viewport of VIEWPORTS) {
    for (const [kind, value] of Object.entries(VALUES)) {
      test(`${base} keeps the row width while typing a long ${kind} value at ${viewport.width}px`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.goto(`/docs/components/${base}/key-value`);

        const root = page.locator("[data-slot=key-value]").first();
        const item = root.locator("[data-slot=key-value-item]").first();
        const valueInput = item.locator("[data-slot=key-value-value-input]");
        const preview = root.locator(
          "xpath=ancestor::*[contains(@class, 'overflow-auto')][1]",
        );
        await expect(async () => {
          await valueInput.fill("x");
          await expect(valueInput).toHaveValue("x", { timeout: 500 });
        }).toPass();
        await valueInput.fill("");

        const rootBox = await root.boundingBox();
        const itemBox = await item.boundingBox();
        const valueBox = await valueInput.boundingBox();

        await valueInput.pressSequentially(value);

        await expect(valueInput).toHaveValue(value);
        expect(await root.boundingBox()).toMatchObject({
          x: rootBox?.x,
          width: rootBox?.width,
        });
        expect(await item.boundingBox()).toMatchObject({
          x: itemBox?.x,
          width: itemBox?.width,
        });
        const grownBox = await valueInput.boundingBox();
        expect(grownBox?.width).toBe(valueBox?.width);
        expect(grownBox?.height).toBeGreaterThan(valueBox?.height ?? 0);
        expect(
          await preview.evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBe(0);
      });
    }
  }
}

for (const base of BASES) {
  for (const viewport of VIEWPORTS) {
    test(`${base} keeps the validation demo width while an error shows at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto(`/docs/components/${base}/key-value`);

      await page.locator("h3#with-validation").scrollIntoViewIfNeeded();
      const root = page
        .locator("h3#with-validation ~ div [data-slot=key-value]")
        .first();
      await root.scrollIntoViewIfNeeded();
      const valueInput = root
        .locator("[data-slot=key-value-value-input]")
        .first();
      await expect(async () => {
        await valueInput.fill("sk_live_xxx");
        await expect(valueInput).toHaveValue("sk_live_xxx", { timeout: 500 });
      }).toPass();

      const rootBox = await root.boundingBox();

      await valueInput.fill("sk_live");

      await expect(root.getByRole("alert").first()).toBeVisible();
      expect(await root.boundingBox()).toMatchObject({
        x: rootBox?.x,
        width: rootBox?.width,
      });
    });
  }
}
