import { expect, test } from "@playwright/test";

for (const base of ["radix", "base", "ui-sdk"]) {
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
