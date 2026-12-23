import { expect, type Locator, type Page, test } from "@playwright/test";

const ITEM_TITLE = "Add keyboard shortcuts to the command menu";

async function openDemo(page: Page, base: string) {
  await page.goto(`/docs/components/${base}/kanban`);
  const columns = page
    .locator('[data-slot="kanban-board"]')
    .first()
    .locator('[data-slot="kanban-column"]');
  const item = columns
    .locator('[data-slot="kanban-item"]')
    .filter({ hasText: ITEM_TITLE });
  await expect(item).toBeVisible();
  // dnd-kit adds the element that describes an item after hydration.
  await expect(async () => {
    const descriptionId = await item.getAttribute("aria-describedby");
    await expect(page.locator(`[id="${descriptionId}"]`)).toBeAttached({
      timeout: 500,
    });
  }).toPass({ timeout: 15_000 });
  return { columns, item };
}

async function dropOnceAnnounced(page: Page, place: string, frames: number) {
  await page.evaluate(
    ([place, frames]) => {
      const observer = new MutationObserver(() => {
        const regions = document.querySelectorAll('[aria-live="assertive"]');
        if (![...regions].some((el) => el.textContent?.includes(place))) return;
        observer.disconnect();
        document.body.dataset.announced = place;
        let remaining = frames;
        requestAnimationFrame(function onFrame() {
          if (remaining-- > 0) {
            requestAnimationFrame(onFrame);
            return;
          }
          document.activeElement?.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: " ",
              code: "Space",
              bubbles: true,
              cancelable: true,
            }),
          );
        });
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
      });
    },
    [place, frames] as const,
  );
}

async function getOrder(items: Locator) {
  const tops = await items.evaluateAll((elements) =>
    elements.map((element) => ({
      title: element.querySelector("span")?.textContent ?? "",
      top: element.getBoundingClientRect().top,
    })),
  );
  return tops.sort((a, b) => a.top - b.top).map((item) => item.title);
}

for (const base of ["radix", "base", "ui-sdk"]) {
  for (const width of [390, 1280]) {
    test.describe(`${base} kanban at ${width}px`, () => {
      test.use({ viewport: { width, height: 800 } });

      test("lands the item where it was announced", async ({ page }) => {
        const { columns, item } = await openDemo(page, base);
        const items = columns.first().locator('[data-slot="kanban-item"]');
        await item.evaluate((element) =>
          element.scrollIntoView({ block: "center" }),
        );

        for (let frames = 0; frames < 8; frames++) {
          const isMovingDown = frames % 2 === 0;
          const position = isMovingDown ? 2 : 1;
          await item.press("Space");
          await expect(item).toHaveAttribute("data-dragging");
          const place = `position ${position} of 3`;
          await dropOnceAnnounced(page, place, frames);
          await expect(async () => {
            await page.keyboard.press(isMovingDown ? "ArrowDown" : "ArrowUp");
            await expect(page.locator("body")).toHaveAttribute(
              "data-announced",
              place,
              { timeout: 1000 },
            );
          }).toPass({ timeout: 5000 });

          await expect(page.locator("[data-dragging]")).toHaveCount(0);
          await expect(
            items.nth(position - 1),
            `Dropped ${frames} frames after the announcement`,
          ).toContainText(ITEM_TITLE);
        }
      });

      test("shows where the item will land", async ({ page }) => {
        const { columns, item } = await openDemo(page, base);
        const items = columns.first().locator('[data-slot="kanban-item"]');
        const [first, second, third] = await getOrder(items);
        const target = await items.nth(1).boundingBox();
        if (!target) throw new Error("No target item");
        await item.hover();
        await page.mouse.down();
        await page.mouse.move(
          target.x + target.width / 2,
          target.y + target.height / 2,
          { steps: 12 },
        );

        const order = [second, first, third];
        await expect.poll(() => getOrder(items)).toEqual(order);
        await page.mouse.up();
        await expect(page.locator("[data-dragging]")).toHaveCount(0);
        await expect(items.first()).toContainText(second ?? "");
        await expect.poll(() => getOrder(items)).toEqual(order);
      });
    });
  }

  test(`${base} kanban announces where an item lands beside a taller one`, async ({
    page,
  }) => {
    const { columns } = await openDemo(page, base);
    const item = columns.first().locator('[data-slot="kanban-item"]').last();
    const items = columns.nth(1).locator('[data-slot="kanban-item"]');
    const title = await item.locator("span").first().innerText();
    await items.first().evaluate((element) => {
      element.style.minHeight = "200px";
    });
    await item.evaluate((element) =>
      element.scrollIntoView({ block: "center" }),
    );
    const from = await item.boundingBox();
    const to = await items.first().boundingBox();
    if (!from || !to) throw new Error("No items");
    const y = to.y + to.height - 8;
    await item.hover();
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2, y, { steps: 6 });
    await page.mouse.move(to.x + to.width / 2, y, { steps: 6 });

    await expect.poll(async () => (await getOrder(items))[1]).toBe(title);
    await expect(
      page.locator('[aria-live="assertive"]', {
        hasText: `${title}, position 2 of 3.`,
      }),
    ).toBeAttached();
    await page.mouse.up();
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    await expect(items.nth(1)).toContainText(title);
  });

  test(`${base} kanban keeps an item dragged slowly across every column`, async ({
    page,
  }) => {
    const { columns } = await openDemo(page, base);
    const item = columns.last().locator('[data-slot="kanban-item"]').first();
    const title = await item.locator("span").first().innerText();
    await columns
      .first()
      .evaluate((element) => element.scrollIntoView({ block: "center" }));

    for (const height of [0.3, 0.5, 0.8]) {
      const from = await columns
        .locator('[data-slot="kanban-item"]')
        .filter({ hasText: title })
        .boundingBox();
      const to = await columns.first().boundingBox();
      const back = await columns.last().boundingBox();
      if (!from || !to || !back) throw new Error("No columns");
      const start = {
        x: from.x + from.width / 2,
        y: from.y + from.height / 2,
      };
      const end = { x: to.x + to.width / 2, y: to.y + to.height * height };
      const steps = 40;

      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      for (let step = 1; step <= steps; step++) {
        await page.mouse.move(
          start.x + ((end.x - start.x) * step) / steps,
          start.y + ((end.y - start.y) * step) / steps,
        );
        await page.waitForTimeout(16);
      }
      await expect(columns.first()).toContainText(title);
      await page.mouse.move(back.x + back.width / 2, start.y, { steps });
      await expect(columns.last()).toContainText(title);
      await page.mouse.up();
      await expect(page.locator("[data-dragging]")).toHaveCount(0);
      await expect(columns.last()).toContainText(title);
    }
  });

  test.describe(`${base} kanban with stacked columns`, () => {
    test.use({ viewport: { width: 390, height: 2000 } });

    test("keeps an item in place while the pointer is still", async ({
      page,
    }) => {
      const { columns } = await openDemo(page, base);
      await columns.first().evaluate((element) => {
        for (
          let parent = element.parentElement;
          parent && parent !== document.body;
          parent = parent.parentElement
        ) {
          if (getComputedStyle(parent).overflowY === "visible") continue;
          parent.style.overflow = "visible";
          parent.style.height = "auto";
          parent.style.maxHeight = "none";
        }
      });
      const source = columns.first().locator('[data-slot="kanban-item"]');
      const target = columns.nth(1).locator('[data-slot="kanban-item"]');

      const last = await target.last().boundingBox();
      if (!last) throw new Error("No target item");
      await source.first().hover();
      await page.mouse.down();
      await page.mouse.move(last.x + last.width / 2, last.y - 30, {
        steps: 12,
      });
      await expect(target).toHaveCount(3);
      await page.mouse.up();
      await expect(page.locator("[data-dragging]")).toHaveCount(0);

      const title = await source.first().locator("span").first().innerText();
      const from = await source.first().boundingBox();
      const column = await columns.nth(1).boundingBox();
      if (!from || !column) throw new Error("No item or column");
      const x = from.x + from.width / 2;
      await page.mouse.move(x, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(x, column.y - 40, { steps: 12 });
      await page.evaluate(
        ([title]) => {
          document.body.dataset.columnChanges = "0";
          let previous = 0;
          new MutationObserver(() => {
            const current = [
              ...document.querySelectorAll(
                '[data-slot="kanban-board"]:first-of-type [data-slot="kanban-column"]',
              ),
            ].findIndex((element) => element.textContent?.includes(title));
            if (current === previous || current === -1) return;
            previous = current;
            const { dataset } = document.body;
            dataset.columnChanges = String(Number(dataset.columnChanges) + 1);
          }).observe(document.body, { subtree: true, childList: true });
        },
        [title] as const,
      );
      for (let y = column.y - 40; y < column.y + 120; y += 8) {
        await page.mouse.move(x, y);
        await page.waitForTimeout(100);
      }

      await expect(columns.nth(1)).toContainText(title);
      await expect(page.locator("body")).toHaveAttribute(
        "data-column-changes",
        "1",
      );
      await page.mouse.up();
      await expect(page.locator("[data-dragging]")).toHaveCount(0);
      await expect(columns.nth(1)).toContainText(title);
    });
  });

  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test.describe(`${base} kanban with ${reducedMotion} motion`, () => {
      test.use({ contextOptions: { reducedMotion } });

      const isReduced = reducedMotion === "reduce";

      test("drops the item", async ({ page }) => {
        const { columns, item } = await openDemo(page, base);
        await item.evaluate((element) =>
          element.scrollIntoView({ block: "center" }),
        );
        await page.evaluate(() => {
          const animate = Element.prototype.animate;
          Element.prototype.animate = function (...args) {
            document.body.dataset.animated = "";
            return animate.apply(this, args);
          };
        });

        const target = await columns
          .nth(1)
          .locator('[data-slot="kanban-item"]')
          .first()
          .boundingBox();
        if (!target) throw new Error("No target item");
        await item.hover();
        await page.mouse.down();
        await page.mouse.move(
          target.x + target.width / 2,
          target.y + target.height / 2,
          { steps: 12 },
        );
        await expect(columns.nth(1)).toContainText(ITEM_TITLE);
        await page.mouse.up();

        await expect(page.locator("[data-dragging]")).toHaveCount(0);
        await expect(columns.nth(1)).toContainText(ITEM_TITLE);
        await expect(page.locator("body[data-animated]")).toHaveCount(
          isReduced ? 0 : 1,
        );
      });

      test("scrolls with the keyboard", async ({ page }) => {
        const { item } = await openDemo(page, base);
        await item.evaluate((element) =>
          element.scrollIntoView({ block: "end" }),
        );
        await page.evaluate(() => {
          const scrollTo = Element.prototype.scrollTo;
          Element.prototype.scrollTo = function (options) {
            if (typeof options === "object") {
              document.body.dataset.scrollBehavior = options.behavior;
            }
            return Reflect.apply(scrollTo, this, [options]);
          };
        });

        await item.press("Space");
        await expect(page.locator("[data-dragging]").first()).toBeVisible();
        await expect(async () => {
          await page.keyboard.press("ArrowDown");
          await expect(page.locator("body")).toHaveAttribute(
            "data-scroll-behavior",
            isReduced ? "instant" : "smooth",
            { timeout: 500 },
          );
        }).toPass({ timeout: 5000 });
      });
    });
  }
}
