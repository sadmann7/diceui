import { expect, test } from "@playwright/test";

for (const base of ["radix", "base", "ui-sdk"]) {
  test(`submits the ${base} form on the first click while a field is edited`, async ({
    page,
  }) => {
    await page.goto(`/docs/components/${base}/editable`);
    await page.locator("#with-form").scrollIntoViewIfNeeded();
    const form = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Update" }) });
    await form.getByRole("button", { name: "Edit" }).first().click();
    await page.keyboard.type("Tony Hawk");

    await form.getByRole("button", { name: "Update" }).hover();
    await page.mouse.down();
    await expect(form.getByRole("textbox")).toHaveCount(0);
    await page.mouse.up();

    await expect(page.locator("[data-sonner-toast]")).toContainText(
      "Tony Hawk",
    );
  });
}
