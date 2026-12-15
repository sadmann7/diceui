import { expect, test } from "@playwright/test";

const BASES = ["radix", "base", "ui-sdk"] as const;

for (const base of BASES) {
  test(`${base} tabs out of an open on focus picker from its last segment`, async ({
    page,
  }) => {
    await page.goto(`/docs/components/${base}/time-picker`);

    const heading = page.locator("#open-on-focus");
    await heading.scrollIntoViewIfNeeded();
    const group = heading.locator(
      "xpath=following::*[@data-slot='time-picker-input-group'][1]",
    );
    await group.scrollIntoViewIfNeeded();
    const segments = group.locator("input[type=text]");
    const trigger = group.locator("[data-slot=time-picker-trigger]");
    const content = page.locator("[data-slot=time-picker-content]:visible");

    await expect(async () => {
      await segments.first().click();
      await expect(content).toHaveCount(1, { timeout: 500 });
    }).toPass();

    const count = await segments.count();
    for (let index = 1; index < count; index++) {
      await page.keyboard.press("Tab");
      await expect(segments.nth(index)).toBeFocused();
    }

    await page.keyboard.press("Tab");
    await expect(trigger).toBeFocused();

    await expect(async () => {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => ({
        isBody: document.activeElement === document.body,
        isInsidePicker: Boolean(
          document.activeElement?.closest(
            "[data-slot=time-picker-input-group], [data-slot=time-picker-content]",
          ),
        ),
      }));
      expect(focus).toEqual({ isBody: false, isInsidePicker: false });
    }).toPass({ timeout: 10_000 });
    await expect(content).toHaveCount(0);
  });
}
