import { expect, test } from "@playwright/test";

for (const base of ["radix", "base", "ui-sdk"]) {
  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test.describe(`${base} scroll spy with ${reducedMotion} motion`, () => {
      test.use({ contextOptions: { reducedMotion } });

      test("scrolls to the section in an app with smooth scrolling", async ({
        page,
      }) => {
        await page.goto(`/docs/components/${base}/scroll-spy`);
        const link = page
          .locator('[data-slot="scroll-spy-link"]')
          .filter({ hasText: "Usage" })
          .first();
        await expect(link).toBeVisible();
        await page.addStyleTag({
          content: "* { scroll-behavior: smooth !important; }",
        });
        await page.evaluate(() => {
          const scrollTo = Element.prototype.scrollTo;
          Element.prototype.scrollTo = function (
            options?: ScrollToOptions | number,
          ) {
            Reflect.apply(scrollTo, this, [options]);
            if (typeof options !== "object") return;
            const distance = Math.abs(this.scrollTop - (options.top ?? 0));
            document.body.dataset.scrolled =
              distance < 1 ? "instant" : "smooth";
          };
        });

        await link.click();

        await expect(page.locator("body")).toHaveAttribute(
          "data-scrolled",
          reducedMotion === "reduce" ? "instant" : "smooth",
        );
      });
    });
  }
}
