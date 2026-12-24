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
