import {
  type BrowserContext,
  expect,
  type Locator,
  type Page,
  type Route,
  test,
} from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

const FIXTURES = path.join(import.meta.dirname, "fixtures/media-player");

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".m2ts": "video/mp2t",
  ".m3u8": "application/vnd.apple.mpegurl",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".vtt": "text/vtt",
};

const DEMOS = [
  { name: "default", heading: null },
  { name: "audio", heading: "audio-player" },
  { name: "audio-tracks", heading: "audio-tracks" },
  { name: "settings", heading: "captions-chapters-and-thumbnails" },
  { name: "custom", heading: "custom-skin" },
  { name: "hls", heading: "hls-playback" },
  { name: "youtube", heading: "youtube" },
  { name: "vimeo", heading: "vimeo" },
  { name: "drm", heading: "drm" },
  { name: "remote-playback", heading: "remote-playback" },
  { name: "storage", heading: "saved-preferences" },
  { name: "error", heading: "with-error-handling" },
  { name: "playlist", heading: "with-playlist" },
] as const;

type DemoName = (typeof DEMOS)[number]["name"];

const UNSTUBBED_DEMOS: DemoName[] = ["youtube", "vimeo", "drm"];

function fulfillFixture(route: Route, file: string) {
  const body = readFileSync(path.join(FIXTURES, file));
  const headers: Record<string, string> = {
    "access-control-allow-origin": "*",
    "accept-ranges": "bytes",
    "content-type":
      CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream",
  };
  const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? "");

  if (!range) return route.fulfill({ status: 200, headers, body });

  const start = Number(range[1]);
  const end = range[2] ? Number(range[2]) : body.length - 1;
  headers["content-range"] = `bytes ${start}-${end}/${body.length}`;
  return route.fulfill({
    status: 206,
    headers,
    body: body.subarray(start, end + 1),
  });
}

function getStreamFixture(url: URL, master: string) {
  const name = path.basename(url.pathname);
  try {
    readFileSync(path.join(FIXTURES, name));
    return name;
  } catch {
    return name.endsWith(".m3u8") ? master : null;
  }
}

async function routeMedia(context: BrowserContext, baseURL: string) {
  const { host } = new URL(baseURL);

  // Demo media comes from fixtures, and every other external host is blocked, so runs don't depend on the network.
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());

    if (url.host === host) return route.fallback();
    if (url.host === "download.blender.org")
      return fulfillFixture(route, "video.mp4");
    if (url.host === "incompetech.com" && url.pathname.endsWith(".mp3"))
      return fulfillFixture(route, "audio.mp3");
    if (url.host === "media-chrome.mux.dev")
      return fulfillFixture(route, "chapters.vtt");
    if (url.host === "image.mux.com") {
      if (url.pathname.endsWith("/storyboard.vtt"))
        return fulfillFixture(route, "storyboard.vtt");
      if (url.pathname.endsWith("/storyboard.jpg"))
        return fulfillFixture(route, "storyboard.jpg");
      if (url.pathname.includes("/thumbnail."))
        return fulfillFixture(route, "poster.jpg");
    }
    if (url.host === "stream.mux.com" && url.pathname.endsWith(".mp4"))
      return fulfillFixture(route, "video.mp4");
    if (url.host === "stream.mux.com" || url.host === "test-streams.mux.dev") {
      const fixture = getStreamFixture(url, "master.m3u8");
      if (fixture) return fulfillFixture(route, fixture);
    }
    if (url.host === "demo.unified-streaming.com") {
      const fixture = getStreamFixture(url, "cmaf-master.m3u8");
      if (fixture) return fulfillFixture(route, fixture);
    }

    return route.abort("blockedbyclient");
  });
}

async function stubCastReceiver(page: Page) {
  await page.addInitScript(() => {
    const remote = Object.assign(new EventTarget(), {
      state: "disconnected",
      watchAvailability: async (callback: (available: boolean) => void) => {
        callback(true);
        return 1;
      },
      cancelWatchAvailability: async () => {},
      prompt: async () => {},
    });
    Object.assign(window, { chrome: {} });
    Object.defineProperty(HTMLMediaElement.prototype, "remote", {
      configurable: true,
      get: () => remote,
    });
  });
}

async function openPage(page: Page, base: string, theme: string) {
  await page.addInitScript((value) => {
    localStorage.setItem("theme", value);
  }, theme);
  await page.goto(`/docs/components/${base}/media-player`);
  await page.evaluate(() => document.fonts.ready);
}

async function getDemo(page: Page, heading: string | null) {
  const demo = heading ? page.locator(`h3#${heading} ~ div`).first() : null;
  const player = (demo ?? page).locator("[data-slot=media-player]").first();
  await expect(async () => {
    await demo?.scrollIntoViewIfNeeded();
    await player.scrollIntoViewIfNeeded({ timeout: 2_000 });
    await expect(player).toBeInViewport();
  }).toPass();
  return player;
}

async function settleMedia(
  player: Locator,
  { name = "media", isRequired = true, canError = false } = {},
) {
  await expect(async () => {
    const isSettled = await player.evaluate(async (element) => {
      const media = element.querySelector("video, audio");
      if (!(media instanceof HTMLMediaElement)) return true;
      if (media.error) return "error";
      media.preload = "auto";
      const deadline = Date.now() + 5_000;
      while (
        Date.now() < deadline &&
        !media.error &&
        (media.readyState < 2 || !Number.isFinite(media.duration))
      ) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      if (media.error) return "error";
      if (!Number.isFinite(media.duration)) return null;
      media.pause();
      const slider = element.querySelector(
        "[data-slot=media-player-seek][aria-valuenow], [data-slot=media-player-seek] [aria-valuenow]",
      );
      const getShownTime = () =>
        slider ? Number(slider.getAttribute("aria-valuenow")) : 1;
      const seek = async (time: number) => {
        const seeked = new Promise((resolve) =>
          media.addEventListener("seeked", resolve, { once: true }),
        );
        media.currentTime = time;
        await seeked;
      };
      if (media.currentTime === 1 && getShownTime() !== 1) await seek(0);
      if (media.currentTime !== 1) await seek(1);
      await new Promise(requestAnimationFrame);
      return (
        media.paused &&
        media.currentTime === 1 &&
        getShownTime() === 1 &&
        media.readyState >= 2
      );
    });
    if (isSettled === "error") {
      expect(canError, `${name} failed to load`).toBe(true);
      return;
    }
    if (isSettled === null) {
      expect(isRequired, `${name} has no duration`).toBe(false);
      return;
    }
    expect(isSettled, `${name} didn't settle at 1 s`).toBe(true);
  }).toPass({ timeout: 30_000 });
}

function getFrame(player: Locator) {
  return player.locator("xpath=ancestor::*[@role='tabpanel'][1]");
}

function getMasks(player: Locator, name: DemoName) {
  if (!UNSTUBBED_DEMOS.includes(name)) return [];
  return [
    player.locator("iframe, video"),
    player.locator("[data-slot=media-player-error]"),
    player.locator("[data-slot=media-player-loading]"),
  ];
}

async function expectRegion(page: Page, regions: Locator[], name: string) {
  await Promise.all(
    regions.map((region) =>
      region.evaluate((element) =>
        Promise.all(
          element
            .getAnimations({ subtree: true })
            .map((animation) => animation.finished),
        ),
      ),
    ),
  );
  const boxes = await Promise.all(
    regions.map((region) => region.boundingBox()),
  );
  const visible = boxes.filter((box) => box !== null);
  const left = Math.max(0, Math.min(...visible.map((box) => box.x)));
  const top = Math.max(0, Math.min(...visible.map((box) => box.y)));
  const right = Math.max(...visible.map((box) => box.x + box.width));
  const bottom = Math.max(...visible.map((box) => box.y + box.height));
  const viewport = page.viewportSize() ?? { width: 1280, height: 900 };

  await expect(page).toHaveScreenshot(name, {
    clip: {
      x: left,
      y: top,
      width: Math.min(right, viewport.width) - left,
      height: Math.min(bottom, viewport.height) - top,
    },
  });
}

for (const base of ["radix", "base", "ui-sdk"]) {
  for (const style of ["nova", "maia"]) {
    for (const width of [375, 1280]) {
      test(`${base} ${style} keeps demo controls over video at ${width}px`, async ({
        page,
        context,
        baseURL,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await routeMedia(context, baseURL ?? "");
        await page.addInitScript((value) => {
          localStorage.setItem("diceui-style", value);
        }, style);
        await openPage(page, base, "light");

        for (const heading of [
          null,
          "custom-skin",
          "remote-playback",
          "saved-preferences",
          "with-error-handling",
        ]) {
          const player = await getDemo(page, heading);
          await settleMedia(player, {
            canError: heading === "with-error-handling",
          });
          const gap = await player.evaluate((element) => {
            const video = element.querySelector("video")?.getClientRects()[0];
            const controls = element
              .querySelector("[data-slot=media-player-controls]")
              ?.getClientRects()[0];
            if (!video || !controls)
              throw new Error("Missing video or controls");
            return controls.bottom - video.bottom;
          });
          const inset = heading === "custom-skin" ? 12 : 0;
          expect(gap, heading ?? "default").toBeCloseTo(-inset, 0);
        }
      });
    }
  }

  for (const theme of ["light", "dark"]) {
    for (const width of [1280, 390]) {
      const variant = `${base}-${theme}-${width}`;

      test.describe(variant, () => {
        test.use({
          viewport: { width, height: width > 500 ? 900 : 844 },
          colorScheme: theme as "light" | "dark",
        });

        test.beforeEach(async ({ context, baseURL }) => {
          await routeMedia(context, baseURL ?? "");
        });

        test("resting demos", async ({ page }) => {
          await openPage(page, base, theme);

          for (const demo of DEMOS) {
            const player = await getDemo(page, demo.heading);
            await settleMedia(player, {
              name: demo.name,
              isRequired: !UNSTUBBED_DEMOS.includes(demo.name),
              canError:
                UNSTUBBED_DEMOS.includes(demo.name) || demo.name === "error",
            });
            // A frame at the viewport's edge can lose its last row of pixels.
            await getFrame(player).evaluate((element) =>
              element.scrollIntoView({ block: "center" }),
            );
            await page.mouse.move(0, 0);
            await page.evaluate(() => {
              if (document.activeElement instanceof HTMLElement)
                document.activeElement.blur();
            });

            await expect(getFrame(player)).toHaveScreenshot(
              `${variant}-${demo.name}.png`,
              { mask: getMasks(player, demo.name) },
            );
          }
        });

        test("cast receiver in range", async ({ page }) => {
          await stubCastReceiver(page);
          await openPage(page, base, theme);

          const player = await getDemo(page, null);
          await settleMedia(player);
          await page.mouse.move(0, 0);
          const cast = player.locator("[data-slot=media-player-cast]");
          if (width > 500) {
            await expect(cast).toBeVisible();
            const [castBox, playerBox] = await Promise.all([
              cast.boundingBox(),
              player.boundingBox(),
            ]);
            if (!castBox || !playerBox) throw new Error("Cast has no box");
            expect(castBox.x + castBox.width).toBeLessThanOrEqual(
              playerBox.x + playerBox.width,
            );
          } else {
            await expect(cast).toBeHidden();
          }
          await expect(
            player.locator("[data-slot=media-player-airplay]"),
          ).toHaveCount(0);
          await expect(getFrame(player)).toHaveScreenshot(
            `${variant}-cast.png`,
          );
        });

        test("interaction states", async ({ page }) => {
          await openPage(page, base, theme);

          const player = await getDemo(page, null);
          await settleMedia(player);
          await player.locator("[data-slot=media-player-play]").hover();
          await expect(
            page.locator("[data-slot=media-player-tooltip][data-open]"),
          ).toBeVisible();
          await expect
            .poll(() =>
              player.evaluate(
                (element) => element.querySelector("video")?.currentTime,
              ),
            )
            .toBe(1);
          await expect(getFrame(player)).toHaveScreenshot(
            `${variant}-tooltip.png`,
          );

          await page.mouse.move(0, 0);
          const speed = player.locator(
            "[data-slot=media-player-playback-speed]",
          );
          if (width > 500) {
            await expect(speed).toBeVisible();
            await speed.click();
            const menu = page.getByRole("menu");
            await expect(menu).toBeVisible();
            await expectRegion(
              page,
              [getFrame(player), menu],
              `${variant}-speed-menu.png`,
            );
            await page.keyboard.press("Escape");
          } else {
            await expect(speed).toBeHidden();
          }

          const settings = await getDemo(
            page,
            "captions-chapters-and-thumbnails",
          );
          await settleMedia(settings);
          await getFrame(settings).evaluate((element) =>
            element.scrollIntoView({ block: "center" }),
          );
          const seek = settings.locator("[data-slot=media-player-seek]");
          const seekBox = await seek.boundingBox();
          if (!seekBox) throw new Error("Seek bar has no box");
          await page.mouse.move(
            seekBox.x + seekBox.width / 2,
            seekBox.y + seekBox.height / 2,
          );
          await expect(seek).toHaveAttribute("data-pointing", "");
          const thumbnail = seek.locator("img").filter({ visible: true });
          if (width > 500) {
            await expect(thumbnail).toHaveJSProperty("complete", true);
          } else {
            await expect(thumbnail).toHaveCount(0);
          }
          await expectRegion(
            page,
            [getFrame(settings)],
            `${variant}-seek-preview.png`,
          );

          await page.mouse.move(0, 0);
          await settings.locator("[data-slot=media-player-settings]").click();
          const settingsMenu = page.getByRole("menu");
          await expect(settingsMenu).toBeVisible();
          await expectRegion(
            page,
            [getFrame(settings), settingsMenu],
            `${variant}-settings-menu.png`,
          );

          await page.getByRole("menuitem", { name: /Quality/ }).click();
          const qualityMenu = page.getByRole("menu").last();
          await expect(
            qualityMenu.getByRole("menuitemradio", { name: /1080p/ }).last(),
          ).toBeVisible();
          await expectRegion(
            page,
            [getFrame(settings), page.getByRole("menu").first(), qualityMenu],
            `${variant}-quality-menu.png`,
          );
          await page.keyboard.press("Escape");
          await page.keyboard.press("Escape");
          await expect(page.getByRole("menu")).toHaveCount(0);

          await settings.focus();
          await page.keyboard.press("c");
          await expect
            .poll(() =>
              settings.evaluate((element) =>
                [...(element.querySelector("video")?.textTracks ?? [])].some(
                  (track) =>
                    track.mode === "showing" && track.activeCues?.length,
                ),
              ),
            )
            .toBe(true);
          await page.mouse.move(0, 0);
          await page.evaluate(() => {
            if (document.activeElement instanceof HTMLElement)
              document.activeElement.blur();
          });
          await expect(getFrame(settings)).toHaveScreenshot(
            `${variant}-captions.png`,
          );
        });
      });
    }
  }
}
