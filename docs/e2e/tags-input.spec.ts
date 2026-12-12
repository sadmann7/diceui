import { expect, test } from "@playwright/test";

for (const base of ["radix", "base"]) {
  test.describe(`${base} sortable tags`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/docs/components/${base}/tags-input`);
      await page.locator("#with-sortable").scrollIntoViewIfNeeded();
      await page
        .locator("#with-sortable ~ div")
        .first()
        .evaluate((element) => element.scrollIntoView({ block: "center" }));
    });

    test("drags a tag by its text", async ({ page }) => {
      const demo = page.locator("#with-sortable ~ div").first();
      const first = demo.getByText("The 900", { exact: true });
      const second = demo.getByText("FS 540", { exact: true });
      await first.dragTo(second, { steps: 12 });
      await expect(demo.locator("[data-dice-collection-item]")).toHaveText([
        "FS 540",
        "The 900",
      ]);
    });

    test("selects text without dragging the edited tag", async ({ page }) => {
      const demo = page.locator("#with-sortable ~ div").first();
      await demo.getByText("FS 540", { exact: true }).hover();
      await demo.getByText("The 900", { exact: true }).dblclick();
      const editor = demo.locator("[data-editing] input");
      await expect(editor).toBeFocused();
      await editor.dragTo(demo.getByText("FS 540", { exact: true }), {
        sourcePosition: { x: 1, y: 5 },
        steps: 12,
      });
      await expect(editor).toBeFocused();
      await page.keyboard.type("Kickflip");
      await page.keyboard.press("Enter");
      await expect(demo.locator("[data-dice-collection-item]")).toHaveText([
        "Kickflip",
        "FS 540",
      ]);
    });

    test("keeps the editor focused when the pointer moves between tags", async ({
      page,
    }) => {
      const demo = page.locator("#with-sortable ~ div").first();
      await demo.getByText("The 900", { exact: true }).dblclick();
      const editor = demo.locator("[data-editing] input");
      await expect(editor).toBeFocused();
      await editor.hover();
      await demo.getByText("FS 540", { exact: true }).hover();
      await expect(editor).toBeFocused();
      await page.keyboard.type("Kickflip");
      await page.keyboard.press("Enter");
      await expect(demo.getByText("Kickflip", { exact: true })).toBeVisible();
    });
  });
}
