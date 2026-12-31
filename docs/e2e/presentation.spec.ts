import { expect, type Page, test } from "@playwright/test";

const BASES = ["radix", "base", "ui-sdk"] as const;

test.setTimeout(60_000);

function demo(page: Page, index: number) {
  return page.locator("[data-slot=presentation]").nth(index);
}

for (const base of BASES) {
  test(`${base} navigates slides from the thumbnail list`, async ({ page }) => {
    await page.goto(`/docs/components/${base}/presentation`);

    const presentation = demo(page, 0);
    const options = presentation.getByRole("option");
    await expect(options.nth(1)).toBeVisible({ timeout: 30_000 });
    const count = await options.count();
    const slide = presentation.locator("[data-slot=presentation-slide]");

    await expect(options.first()).toHaveAttribute("aria-selected", "true");
    const firstSlide = await slide.innerHTML();

    await options.nth(1).click();
    await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => slide.innerHTML()).not.toBe(firstSlide);

    await page.keyboard.press("ArrowDown");
    await expect(options.nth(2)).toBeFocused();
    await expect(options.nth(2)).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("End");
    await expect(options.nth(count - 1)).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await page.keyboard.press("Home");
    await expect(options.first()).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => slide.innerHTML()).toBe(firstSlide);
  });

  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test.describe(`${base} presentation with ${reducedMotion} motion`, () => {
      test.use({ contextOptions: { reducedMotion } });

      test("drops a slide in the editing demo", async ({ page }) => {
        await page.goto(`/docs/components/${base}/presentation`);
        await page.locator("#editing").scrollIntoViewIfNeeded();
        const presentation = demo(page, 1);
        const slides = presentation.getByRole("option");
        await expect(slides.nth(1)).toBeVisible({ timeout: 30_000 });
        // Dragging near the viewport's edge scrolls the page.
        await presentation.evaluate((element) =>
          element.scrollIntoView({ block: "center" }),
        );
        await page.evaluate(() => {
          const animate = Element.prototype.animate;
          Element.prototype.animate = function (...args) {
            document.body.dataset.animated = "";
            return animate.apply(this, args);
          };
        });

        const target = await slides.nth(1).boundingBox();
        if (!target) throw new Error("No target slide");
        await slides.first().hover();
        await page.mouse.down();
        // A slide dropped exactly on its slot has nowhere to animate to.
        await page.mouse.move(
          target.x + target.width / 2,
          target.y + target.height * 0.75,
          { steps: 12 },
        );
        await page.mouse.up();
        await expect(
          presentation.getByText(/dropped over .*\/slide2\.xml$/),
        ).toBeAttached();

        await expect(page.locator("body[data-animated]")).toHaveCount(
          reducedMotion === "reduce" ? 0 : 1,
        );
      });
    });
  }

  test(`${base} sets the zoom and text color from the editing toolbar`, async ({
    page,
  }) => {
    await page.goto(`/docs/components/${base}/presentation`);

    await page.locator("#editing").scrollIntoViewIfNeeded();
    const presentation = demo(page, 1);
    await presentation.scrollIntoViewIfNeeded();
    await expect(presentation.getByRole("option").nth(1)).toBeVisible({
      timeout: 30_000,
    });
    const zoom = page.getByRole("combobox", { name: "Zoom" });
    await zoom.scrollIntoViewIfNeeded();
    await expect(zoom).toHaveText(/Fit · \d+%/);

    await zoom.click();
    await page.getByRole("option", { name: "100%", exact: true }).click();
    await expect(zoom).toHaveText(/^100%\W?$/);

    const textColor = page.getByRole("button", { name: "Text color" });
    await expect(textColor).toBeDisabled();
    const title = await presentation
      .locator("[data-slot=presentation-slide]")
      .getByText("After the")
      .first()
      .boundingBox();
    await page.mouse.click(
      title!.x + title!.width / 2,
      title!.y + title!.height / 2,
    );
    await expect(textColor).toBeEnabled();
    await textColor.click();
    await page.getByRole("menuitem", { name: "Red" }).click();
    await expect(textColor.locator("span[aria-hidden=true]")).toHaveCSS(
      "background-color",
      "rgb(220, 38, 38)",
    );
    await page.getByRole("button", { name: "Text box" }).hover();
    await expect(
      page.getByText("Text box", { exact: true }).locator("visible=true"),
    ).toHaveCount(1);
  });

  test(`${base} keeps the outline on the slide when a shape hangs past its edge`, async ({
    page,
  }) => {
    await page.goto(`/docs/components/${base}/presentation`);
    await page.locator("#editing").scrollIntoViewIfNeeded();
    const presentation = demo(page, 1);
    const slide = presentation.locator("[data-slot=presentation-slide]");
    const title = slide.getByText("After the").first();
    await expect(title).toBeVisible({ timeout: 30_000 });
    await presentation.evaluate((element) =>
      element.scrollIntoView({ block: "center" }),
    );
    const readWidths = () =>
      slide.evaluate((element) => {
        const room = element.firstElementChild!;
        const surface = room.firstElementChild!;
        const outlined = [element, surface].find((candidate) => {
          const { borderTopWidth, boxShadow } = getComputedStyle(candidate);
          return borderTopWidth !== "0px" || boxShadow !== "none";
        });
        const getWidth = (target?: Element) =>
          Math.round(target?.getBoundingClientRect().width ?? 0);
        return {
          room: getWidth(room),
          surface: getWidth(surface),
          outlined: getWidth(outlined),
        };
      });
    const { surface } = await readWidths();

    const from = await title.boundingBox();
    const edge = await slide.boundingBox();
    if (!from || !edge) throw new Error("No slide");
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(edge.x + 4, from.y + from.height / 2, { steps: 12 });
    await page.mouse.up();

    await expect
      .poll(async () => (await readWidths()).room)
      .toBeGreaterThan(surface);
    const after = await readWidths();
    expect(after.surface).toBe(surface);
    expect(Math.abs(after.outlined - surface)).toBeLessThanOrEqual(2);
  });
}
