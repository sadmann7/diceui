import { expect, test } from "@playwright/test";

for (const base of ["radix", "base", "ui-sdk"]) {
  for (const width of [390, 1280]) {
    test.describe(`${base} controlled tour at ${width}px`, () => {
      test.use({
        contextOptions: { reducedMotion: "reduce" },
        viewport: { width, height: 844 },
      });

      for (const top of [150, 650]) {
        test(`moves through the steps with the external buttons at ${top}px`, async ({
          page,
        }) => {
          await page.goto(`/docs/components/${base}/tour`);
          const start = page.locator("#controlled-start-btn");
          await expect(async () => {
            await page.locator("#controlled").scrollIntoViewIfNeeded();
            await expect(start).toBeVisible({ timeout: 1000 });
          }).toPass();
          const controls = start.locator("..");
          const step = page.locator('[data-slot="tour-step"]');

          async function press(name: string) {
            const button = controls.getByRole("button", { name });
            await expect
              .poll(() =>
                button.evaluate((element) => {
                  const { x, y, width, height } =
                    element.getBoundingClientRect();
                  return element.contains(
                    document.elementFromPoint(x + width / 2, y + height / 2),
                  );
                }),
              )
              .toBe(true);
            await button.click();
          }

          await start.evaluate((element, top) => {
            window.scrollBy({
              top: element.getBoundingClientRect().top - top,
              behavior: "instant",
            });
          }, top);
          await expect(async () => {
            await press("Start");
            await expect(step).toContainText("1 / 4", { timeout: 1000 });
          }).toPass();

          for (const count of [2, 3, 4]) {
            await press("Next");
            await expect(step).toContainText(`${count} / 4`);
          }
          await press("Prev");
          await expect(step).toContainText("3 / 4");
        });
      }
    });
  }

  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test.describe(`${base} tour with ${reducedMotion} motion`, () => {
      test.use({ contextOptions: { reducedMotion } });

      test("scrolls to the step in an app with smooth scrolling", async ({
        page,
      }) => {
        await page.goto(`/docs/components/${base}/tour`);
        const start = page.getByRole("button", { name: "Start Tour" }).first();
        await start.evaluate((element) =>
          element.scrollIntoView({ block: "end" }),
        );
        await page.addStyleTag({
          content: "html { scroll-behavior: smooth !important; }",
        });
        await page.evaluate(() => {
          const scrollTo = window.scrollTo;
          window.scrollTo = (options?: ScrollToOptions | number) => {
            Reflect.apply(scrollTo, window, [options]);
            if (typeof options !== "object") return;
            const distance = Math.abs(window.scrollY - (options.top ?? 0));
            document.body.dataset.scrolled =
              distance < 1 ? "instant" : "smooth";
          };
        });

        const next = page.getByRole("button", { name: "Next" });
        await expect(async () => {
          await start.click();
          await expect(next).toBeVisible({ timeout: 1000 });
        }).toPass();
        await next.click();

        await expect(page.locator("body")).toHaveAttribute(
          "data-scrolled",
          reducedMotion === "reduce" ? "instant" : "smooth",
        );
      });
    });
  }
}
