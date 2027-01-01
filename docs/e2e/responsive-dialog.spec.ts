import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

for (const base of ["radix", "base", "ui-sdk"]) {
  test(`${base} keeps space between the description and the buttons in the drawer`, async ({
    page,
  }) => {
    await page.goto(`/docs/components/${base}/responsive-dialog`);
    await page.locator("#confirmation-dialog").scrollIntoViewIfNeeded();

    const cancel = page.getByRole("button", { name: "Cancel" });
    await expect(async () => {
      await page.getByRole("button", { name: "Delete Project" }).click();
      await expect(cancel).toBeVisible({ timeout: 500 });
    }).toPass();

    const getGap = () =>
      page.evaluate(() => {
        const [description, button] = [
          "[data-slot=drawer-description]",
          "[data-slot=drawer-footer] button",
        ].map((selector) =>
          document.querySelector(selector)?.getBoundingClientRect(),
        );
        return button && description ? button.top - description.bottom : null;
      });
    await expect.poll(getGap).toBeGreaterThanOrEqual(16);
  });
}
