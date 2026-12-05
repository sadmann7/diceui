import { chromium } from "@playwright/test";
const [base, out, label, theme = "dark"] = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext({
  viewport: { width: 1280, height: 900 },
  colorScheme: theme,
});
const page = await ctx.newPage();
await page.addInitScript((t) => {
  localStorage.setItem("theme", t);
  const remote = Object.assign(new EventTarget(), {
    state: "disconnected",
    watchAvailability: async (cb) => {
      cb(true);
      return 1;
    },
    cancelWatchAvailability: async () => {},
    prompt: async () => {
      window.__prompted = (window.__prompted ?? 0) + 1;
    },
  });
  Object.assign(window, { chrome: {} });
  Object.defineProperty(HTMLMediaElement.prototype, "remote", {
    configurable: true,
    get: () => remote,
  });
}, theme);
await page.goto(`${base}/docs/components/radix/media-player`, {
  waitUntil: "networkidle",
});
const player = page.locator("[data-slot=media-player]").first();
await player.scrollIntoViewIfNeeded();
await player.hover();
await page.waitForTimeout(1500);
const cast = player.locator("[data-slot=media-player-cast]");
console.log(label, "cast visible:", await cast.isVisible().catch(() => false));
if (await cast.isVisible()) {
  await cast.hover();
  await page.waitForTimeout(1200);
}
const box = await player.boundingBox();
await page.screenshot({
  path: out,
  clip: { x: box.x, y: box.y, width: box.width, height: box.height + 60 },
});
await b.close();
