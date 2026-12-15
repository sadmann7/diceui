import { chromium } from "@playwright/test";
const A = "/home/agent/artifacts/diceui/ui-sdk-base";
const B = "http://localhost:3150";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
async function go(path) {
  await page.goto(B + path, { waitUntil: "networkidle", timeout: 180000 });
  await page.waitForTimeout(1500);
}
async function previewIn() {
  const preview = page.locator('[role="tabpanel"]').first();
  await preview.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500);
}
await go("/docs/components/radix/status");
await page.screenshot({ path: `${A}/docs-radix-status.png` });
await go("/docs/components/ui-sdk/status");
await page.screenshot({ path: `${A}/docs-ui-sdk-status.png` });
await go("/docs/components/base/kanban");
await page.screenshot({ path: `${A}/docs-base-kanban-soon.png` });
await go("/docs/components/ui-sdk/data-table");
await previewIn();
await page.screenshot({ path: `${A}/docs-ui-sdk-data-table.png` });
await go("/docs/components/radix/data-table");
await previewIn();
await page.screenshot({ path: `${A}/docs-radix-data-table.png` });
await go("/docs/components/ui-sdk/data-grid");
await previewIn();
await page.screenshot({ path: `${A}/docs-ui-sdk-data-grid.png` });
await go("/docs/components/ui-sdk/faceted");
await previewIn();
await page.locator('[role="tabpanel"] button').first().click();
await page.waitForTimeout(800);
await page.screenshot({ path: `${A}/docs-ui-sdk-faceted-open.png` });
await page.keyboard.press("ArrowDown");
await page.keyboard.press("Enter");
await page.waitForTimeout(500);
await page.screenshot({ path: `${A}/docs-ui-sdk-faceted-picked.png` });
await go("/docs/components/radix/faceted");
await previewIn();
await page.locator('[role="tabpanel"] button').first().click();
await page.waitForTimeout(800);
await page.screenshot({ path: `${A}/docs-radix-faceted-open.png` });
await go("/docs/components/ui-sdk/responsive-dialog");
await previewIn();
await page.locator('[role="tabpanel"] button').first().click();
await page.waitForTimeout(800);
await page.screenshot({ path: `${A}/docs-ui-sdk-responsive-dialog.png` });
await go("/docs/components/ui-sdk/relative-time-card");
await previewIn();
await page.locator('[role="tabpanel"] button').first().hover();
await page.waitForTimeout(1500);
await page.screenshot({ path: `${A}/docs-ui-sdk-relative-time-card.png` });
for (const name of ["swap", "color-swatch", "stat", "sortable", "tags-input", "combobox", "listbox", "mention", "checkbox-group"]) {
  await go(`/docs/components/ui-sdk/${name}`);
  await previewIn();
  await page.screenshot({ path: `${A}/docs-ui-sdk-${name}.png` });
}
console.log("errors:", JSON.stringify(errors, null, 1));
await browser.close();
