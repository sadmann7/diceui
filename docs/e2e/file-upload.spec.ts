import { expect, test } from "@playwright/test";

function getFile(name: string, size = 1) {
  return { name, mimeType: "text/plain", buffer: Buffer.alloc(size) };
}

for (const base of ["radix", "base", "ui-sdk"]) {
  test(`${base} keeps the listed files in the file input`, async ({ page }) => {
    await page.goto(`/docs/components/${base}/file-upload`);

    const root = page.locator("[data-slot=file-upload]").first();
    const input = root.locator("input[type=file]");
    const items = root.locator("[data-slot=file-upload-item]");
    const getInputFiles = () =>
      input.evaluate((element: HTMLInputElement) =>
        Array.from(element.files ?? [], (file) => file.name),
      );

    await expect(async () => {
      await input.setInputFiles(getFile("one.txt"));
      await expect(items).toHaveCount(1, { timeout: 500 });
    }).toPass();
    expect(await getInputFiles()).toEqual(["one.txt"]);

    await input.setInputFiles(getFile("large.txt", 6 * 1024 * 1024));
    await expect.poll(getInputFiles).toEqual(["one.txt"]);

    await input.setInputFiles(getFile("two.txt"));
    await expect(items).toHaveCount(2);
    expect(await getInputFiles()).toEqual(["one.txt", "two.txt"]);

    await items.first().getByRole("button").click();
    await expect(items).toHaveCount(1);
    expect(await getInputFiles()).toEqual(["two.txt"]);
  });
}

for (const base of ["radix", "base", "ui-sdk"]) {
  test(`${base} keeps the form demo's delete button in view for a long file name`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/docs/components/${base}/file-upload`);

    const heading = page.locator("h3#with-form");
    const form = page.locator("h3#with-form + p + div form");
    await expect(async () => {
      await heading.scrollIntoViewIfNeeded();
      await expect(form).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });

    const item = form.locator("[data-slot=file-upload-item]");
    await expect(async () => {
      await form.locator("input[type=file]").setInputFiles({
        name: `${"long-file-name-".repeat(10)}.png`,
        mimeType: "image/png",
        buffer: Buffer.alloc(1),
      });
      await expect(item).toHaveCount(1, { timeout: 500 });
    }).toPass();

    await expect(item.getByRole("button", { name: "Delete" })).toBeInViewport({
      ratio: 1,
    });
  });
}
