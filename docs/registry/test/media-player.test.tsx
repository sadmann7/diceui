import "@testing-library/jest-dom/vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nProvider } from "@videojs/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseMediaPlayer from "@/registry/bases/base/ui/media-player";
import * as RadixMediaPlayer from "@/registry/bases/radix/ui/media-player";
import * as UiSdkMediaPlayer from "@/registry/bases/ui-sdk/ui/media-player";
import { STYLES } from "@/registry/styles";
import { getRules } from "@/scripts/sync-styles.mts";

Element.prototype.getAnimations ??= () => [];
Element.prototype.scrollIntoView ??= () => {};
HTMLElement.prototype.showPopover ??= function () {};
HTMLElement.prototype.hidePopover ??= function () {};

// jsdom can't open a popover, so its stylesheet keeps the UI SDK menus hidden.
const openPopoverStyle = document.createElement("style");
openPopoverStyle.textContent =
  "[popover][data-open] { display: block !important; }";
document.head.append(openPopoverStyle);

const DURATION = 100;
const HAVE_ENOUGH_DATA = 4;

interface MediaState {
  paused: boolean;
  currentTime: number;
  seeking: boolean;
}

const mediaStates = new WeakMap<HTMLMediaElement, MediaState>();

function getMediaState(media: HTMLMediaElement) {
  let state = mediaStates.get(media);
  if (!state) {
    state = { paused: true, currentTime: 0, seeking: false };
    mediaStates.set(media, state);
  }
  return state;
}

function dispatchMediaEvents(media: HTMLMediaElement, ...types: string[]) {
  for (const type of types) media.dispatchEvent(new Event(type));
}

function stubMedia() {
  const proto = HTMLMediaElement.prototype;

  const play = vi.spyOn(proto, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    getMediaState(this).paused = false;
    dispatchMediaEvents(this, "play", "playing");
    return Promise.resolve();
  });
  const pause = vi.spyOn(proto, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    getMediaState(this).paused = true;
    dispatchMediaEvents(this, "pause");
  });
  vi.spyOn(proto, "load").mockImplementation(() => {});

  vi.spyOn(proto, "paused", "get").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    return getMediaState(this).paused;
  });
  vi.spyOn(proto, "seeking", "get").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    return getMediaState(this).seeking;
  });
  vi.spyOn(proto, "currentTime", "get").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    return getMediaState(this).currentTime;
  });
  vi.spyOn(proto, "currentTime", "set").mockImplementation(function (
    this: HTMLMediaElement,
    time: number,
  ) {
    const state = getMediaState(this);
    state.currentTime = time;
    state.seeking = true;
    dispatchMediaEvents(this, "seeking");
    queueMicrotask(() => {
      state.seeking = false;
      dispatchMediaEvents(this, "seeked", "timeupdate");
    });
  });
  vi.spyOn(proto, "duration", "get").mockReturnValue(DURATION);
  vi.spyOn(proto, "readyState", "get").mockReturnValue(HAVE_ENOUGH_DATA);
  vi.spyOn(proto, "audioTracks", "get").mockReturnValue(
    Object.assign(new EventTarget(), {
      length: 0,
      *[Symbol.iterator]() {},
    }) as never,
  );
  vi.spyOn(proto, "seekable", "get").mockReturnValue({
    length: 1,
    start: () => 0,
    end: () => DURATION,
  });

  return { play, pause };
}

function stubFinePointer() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function stubIntersectionObserver() {
  const callbacks = new Set<IntersectionObserverCallback>();

  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe() {
        callbacks.add(this.callback);
      }
      disconnect() {
        callbacks.delete(this.callback);
      }
    },
  );

  return (isIntersecting: boolean) => {
    act(() => {
      for (const callback of callbacks)
        callback(
          [{ isIntersecting } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        );
    });
  };
}

function advanceMedia(time: number) {
  const video = getVideo();
  act(() => {
    getMediaState(video).currentTime = time;
    dispatchMediaEvents(video, "timeupdate");
  });
}

function getVideo() {
  const video = document.querySelector("video");
  if (!video) throw new Error("No video element rendered");
  return video;
}

function getPlayer() {
  const player = document.querySelector<HTMLElement>(
    "[data-slot='media-player']",
  );
  if (!player) throw new Error("No media player rendered");
  return player;
}

function queryTooltip() {
  return document.querySelector("[data-slot='media-player-tooltip']");
}

async function flushStore() {
  await act(async () => {});
}

function pressKey(key: string) {
  const player = getPlayer();
  act(() => player.focus());
  fireEvent.keyDown(player, { key });
}

describe.each([
  ["radix", RadixMediaPlayer],
  ["base", BaseMediaPlayer],
  ["ui-sdk", UiSdkMediaPlayer],
])(
  "MediaPlayer (%s)",
  (
    baseName,
    {
      MediaPlayer,
      MediaPlayerAirPlay,
      MediaPlayerCast,
      MediaPlayerControls,
      MediaPlayerLoop,
      MediaPlayerPlay,
      MediaPlayerPlaybackSpeed,
      MediaPlayerSeek,
      MediaPlayerSeekBackward,
      MediaPlayerSeekForward,
      MediaPlayerSeekIndicator,
      MediaPlayerSettings,
      MediaPlayerShortcuts,
      MediaPlayerStatusIndicator,
      MediaPlayerVideo,
      MediaPlayerVolume,
      MediaPlayerVolumeIndicator,
      useMediaPlayer,
    },
  ) => {
    let media: ReturnType<typeof stubMedia>;

    beforeEach(() => {
      media = stubMedia();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    async function renderPlayer(
      props: React.ComponentProps<typeof MediaPlayer> = {},
      children: React.ReactNode = null,
    ) {
      render(
        <MediaPlayer {...props}>
          <MediaPlayerVideo src="video.mp4" />
          <MediaPlayerControls>
            <MediaPlayerPlay />
            <MediaPlayerSeekBackward />
            <MediaPlayerSeekForward />
            <MediaPlayerLoop />
            <MediaPlayerVolume />
            {children}
          </MediaPlayerControls>
        </MediaPlayer>,
      );
      await flushStore();
    }

    test("marks each control with its data-slot", async () => {
      await renderPlayer({}, <MediaPlayerSettings />);

      for (const slot of [
        "play",
        "seek-backward",
        "seek-forward",
        "loop",
        "mute",
        "settings",
      ]) {
        expect(
          document.querySelector(`button[data-slot=media-player-${slot}]`),
          slot,
        ).toBeInTheDocument();
      }
    });

    test("moves through an open menu with the arrow keys, not the volume", async () => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      await renderPlayer({}, <MediaPlayerPlaybackSpeed />);

      await user.click(screen.getByRole("button", { name: /^Playback rate/ }));
      await screen.findByRole("menu");
      await user.keyboard("{ArrowDown}");

      expect(document.activeElement).toHaveAttribute("role", "menuitemradio");
      expect(getVideo().volume).toBe(1);
    });

    // Base UI radio items keep the menu open after a choice.
    test.skipIf(baseName === "base")(
      "closes the playback speed menu after a choice",
      async () => {
        const user = userEvent.setup({ pointerEventsCheck: 0 });
        await renderPlayer({}, <MediaPlayerPlaybackSpeed />);

        await user.click(
          screen.getByRole("button", { name: /^Playback rate/ }),
        );
        await user.click(
          await screen.findByRole("menuitemradio", { name: /1\.5/ }),
        );

        await waitFor(() =>
          expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
        );
        expect(getVideo().playbackRate).toBe(1.5);
      },
    );

    describe("play and pause", () => {
      test("plays the media and switches the button to pause", async () => {
        await renderPlayer();

        fireEvent.click(screen.getByRole("button", { name: "Play" }));

        expect(media.play).toHaveBeenCalledOnce();
        expect(getVideo().paused).toBe(false);
        const pauseButton = await screen.findByRole("button", {
          name: "Pause",
        });
        expect(pauseButton).not.toHaveAttribute("data-paused");
      });

      test("pauses the media on a second click", async () => {
        await renderPlayer();

        fireEvent.click(screen.getByRole("button", { name: "Play" }));
        fireEvent.click(await screen.findByRole("button", { name: "Pause" }));

        expect(media.pause).toHaveBeenCalledOnce();
        expect(getVideo().paused).toBe(true);
        const playButton = await screen.findByRole("button", { name: "Play" });
        expect(playButton).toHaveAttribute("data-paused");
      });
    });

    describe("seek", () => {
      test("seeks forward by the long step and back by the short step", async () => {
        await renderPlayer();

        fireEvent.click(
          screen.getByRole("button", { name: "Seek forward 10 seconds" }),
        );
        await waitFor(() => expect(getVideo().currentTime).toBe(10));

        fireEvent.click(
          screen.getByRole("button", { name: "Seek backward 5 seconds" }),
        );
        await waitFor(() => expect(getVideo().currentTime).toBe(5));
      });

      test("clamps a backward seek at the start", async () => {
        await renderPlayer();

        fireEvent.click(
          screen.getByRole("button", { name: "Seek backward 5 seconds" }),
        );

        await waitFor(() => expect(getVideo().currentTime).toBe(0));
      });
    });

    describe("tooltip", () => {
      test("shows the control's label after the hover delay", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        await renderPlayer();

        fireEvent.pointerEnter(screen.getByRole("button", { name: "Play" }), {
          pointerType: "mouse",
        });
        await flushStore();
        expect(queryTooltip()).not.toBeInTheDocument();

        await act(async () => {
          vi.advanceTimersByTime(600);
        });

        expect(queryTooltip()).toHaveTextContent("Play");
      });

      test("shows the control's label on focus", async () => {
        stubFinePointer();
        await renderPlayer();

        act(() => screen.getByRole("button", { name: "Loop" }).focus());
        await flushStore();

        expect(queryTooltip()).toHaveTextContent("Loop");
      });

      test("renders no tooltip when showTooltip is false", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        stubFinePointer();
        await renderPlayer({ showTooltip: false });

        fireEvent.pointerEnter(screen.getByRole("button", { name: "Play" }), {
          pointerType: "mouse",
        });
        await act(async () => {
          vi.advanceTimersByTime(600);
        });
        act(() => screen.getByRole("button", { name: "Loop" }).focus());
        await flushStore();

        expect(queryTooltip()).not.toBeInTheDocument();
      });
    });

    describe("seek time and chapters", () => {
      test("renders the time labels with showTime", async () => {
        await renderPlayer({}, <MediaPlayerSeek showTime />);

        const seekContainer = document.querySelector(
          "[data-slot='media-player-seek-container']",
        );
        expect(seekContainer).toBeInTheDocument();
        const times = seekContainer?.querySelectorAll("time") ?? [];
        expect(times).toHaveLength(2);
        expect(times[0]).toHaveTextContent("0:00");
        await waitFor(() => expect(times[1]).toHaveTextContent("1:40"));
      });

      test("renders no time labels by default", async () => {
        await renderPlayer({}, <MediaPlayerSeek />);

        expect(
          document.querySelector("[data-slot='media-player-seek']"),
        ).toBeInTheDocument();
        expect(
          document.querySelector("[data-slot='media-player-seek-container']"),
        ).not.toBeInTheDocument();
        expect(document.querySelector("time")).not.toBeInTheDocument();
      });

      test("renders the chapters track by default", async () => {
        await renderPlayer({}, <MediaPlayerSeek />);

        expect(
          document.querySelector(".cn-media-player-seek-chapters"),
        ).toBeInTheDocument();
      });

      test("renders no chapters track when showChapter is false", async () => {
        await renderPlayer({}, <MediaPlayerSeek showChapter={false} />);

        expect(
          document.querySelector(".cn-media-player-seek-chapters"),
        ).not.toBeInTheDocument();
      });
    });

    function Chapters({ starts }: { starts: number[] }) {
      const store = useMediaPlayer();

      React.useEffect(() => {
        const track = store.addTextTrack({
          kind: "chapters",
          cues: starts.map((startTime) => ({
            startTime,
            text: `Chapter at ${startTime}`,
          })),
        });
        return () => track.remove();
      }, [store, starts]);

      return null;
    }

    describe("shortcuts help", () => {
      test("opens with ? and lists the registered shortcuts", async () => {
        await renderPlayer({}, <MediaPlayerShortcuts />);

        pressKey("?");

        const dialog = await screen.findByRole("dialog", {
          name: "Keyboard shortcuts",
        });
        expect(dialog).toHaveTextContent("Play or pause");
        expect(dialog).toHaveTextContent("Step one frame while paused");
        expect(dialog).toHaveTextContent("Loop");
        expect(dialog).not.toHaveTextContent("Download");
        expect(dialog).not.toHaveTextContent("Previous or next chapter");

        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        await waitFor(() =>
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
        );
      });

      test("closes with ? and reports each change once", async () => {
        const onOpenChange = vi.fn();
        await renderPlayer(
          {},
          <MediaPlayerShortcuts onOpenChange={onOpenChange} />,
        );

        pressKey("?");
        const dialog = await screen.findByRole("dialog");
        fireEvent.keyDown(dialog, { key: "?" });

        await waitFor(() =>
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
        );
        expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
      });

      test("keeps Tab focus inside the dialog", async () => {
        await renderPlayer({}, <MediaPlayerShortcuts />);

        pressKey("?");
        const dialog = await screen.findByRole("dialog");
        const close = screen.getByRole("button", { name: "Close" });
        act(() => close.focus());

        fireEvent.keyDown(close, { key: "Tab" });
        expect(dialog).toContainElement(document.activeElement as HTMLElement);
        expect(document.activeElement).not.toBe(close);

        fireEvent.keyDown(document.activeElement as Element, { key: "Tab" });
        expect(document.activeElement).toBe(close);
      });

      test("lists the chapter keys when the media has chapters", async () => {
        await renderPlayer(
          {},
          <>
            <Chapters starts={[0, 50]} />
            <MediaPlayerShortcuts defaultOpen />
          </>,
        );

        expect(
          await screen.findByText("Previous or next chapter"),
        ).toBeInTheDocument();
      });
    });

    describe("translations", () => {
      test("labels the settings button in English by default", async () => {
        await renderPlayer({}, <MediaPlayerSettings />);

        expect(
          screen.getByRole("button", { name: "Settings" }),
        ).toBeInTheDocument();
      });

      test("translates the settings, loop and help labels", async () => {
        render(
          <I18nProvider
            locale="fr"
            translations={{
              menu: { settings: "Paramètres" },
              buttons: { loop: "Boucle" },
              shortcuts: { title: "Raccourcis clavier" },
            }}
          >
            <MediaPlayer>
              <MediaPlayerVideo src="video.mp4" />
              <MediaPlayerControls>
                <MediaPlayerLoop />
                <MediaPlayerSettings />
              </MediaPlayerControls>
              <MediaPlayerShortcuts defaultOpen />
            </MediaPlayer>
          </I18nProvider>,
        );
        await flushStore();

        expect(
          screen.getByRole("button", { name: "Paramètres" }),
        ).toBeInTheDocument();
        expect(
          screen.getByRole("button", { name: "Boucle" }),
        ).toBeInTheDocument();
        expect(
          screen.getByRole("dialog", { name: "Raccourcis clavier" }),
        ).toBeInTheDocument();
      });
    });

    describe("keyboard", () => {
      test("toggles playback with space and k", async () => {
        await renderPlayer();

        pressKey(" ");
        expect(media.play).toHaveBeenCalledOnce();
        await screen.findByRole("button", { name: "Pause" });

        pressKey("k");
        expect(media.pause).toHaveBeenCalledOnce();
        await screen.findByRole("button", { name: "Play" });
      });

      test("seeks with the arrow keys", async () => {
        await renderPlayer();

        pressKey("ArrowRight");
        await waitFor(() => expect(getVideo().currentTime).toBe(5));

        pressKey("ArrowRight");
        await waitFor(() => expect(getVideo().currentTime).toBe(10));

        pressKey("ArrowLeft");
        await waitFor(() => expect(getVideo().currentTime).toBe(5));
      });

      test("toggles mute with m", async () => {
        await renderPlayer();

        pressKey("m");

        expect(getVideo().muted).toBe(true);
        expect(
          await screen.findByRole("button", { name: "Unmute" }),
        ).toBeInTheDocument();

        pressKey("m");

        expect(getVideo().muted).toBe(false);
        expect(
          await screen.findByRole("button", { name: "Mute" }),
        ).toBeInTheDocument();
      });

      test("toggles loop with r", async () => {
        await renderPlayer();
        const loopButton = screen.getByRole("button", { name: "Loop" });
        expect(loopButton).toHaveAttribute("aria-pressed", "false");

        pressKey("r");

        expect(getVideo().loop).toBe(true);
        expect(loopButton).toHaveAttribute("aria-pressed", "true");

        pressKey("r");

        expect(getVideo().loop).toBe(false);
        expect(loopButton).toHaveAttribute("aria-pressed", "false");
      });

      test("shows the loop button as pressed when the video loops", async () => {
        render(
          <MediaPlayer>
            <MediaPlayerVideo src="video.mp4" loop />
            <MediaPlayerControls>
              <MediaPlayerLoop />
            </MediaPlayerControls>
          </MediaPlayer>,
        );
        await flushStore();
        const loopButton = screen.getByRole("button", { name: "Loop" });
        expect(loopButton).toHaveAttribute("aria-pressed", "true");

        pressKey("r");

        expect(getVideo().loop).toBe(false);
        expect(loopButton).toHaveAttribute("aria-pressed", "false");
      });

      test("steps one frame with . and , while paused", async () => {
        await renderPlayer();

        pressKey(".");
        await waitFor(() => expect(getVideo().currentTime).toBeCloseTo(1 / 30));

        pressKey(".");
        await waitFor(() => expect(getVideo().currentTime).toBeCloseTo(2 / 30));

        pressKey(",");
        await waitFor(() => expect(getVideo().currentTime).toBeCloseTo(1 / 30));
      });

      test("doesn't step frames while playing", async () => {
        await renderPlayer();

        fireEvent.click(screen.getByRole("button", { name: "Play" }));
        await screen.findByRole("button", { name: "Pause" });
        pressKey(".");
        await flushStore();

        expect(getVideo().currentTime).toBe(0);
      });

      test("jumps between chapters with the chapter keys", async () => {
        const modifier = /Mac|iPhone|iPad|iPod/.test(navigator.platform)
          ? { altKey: true }
          : { ctrlKey: true };
        await renderPlayer({}, <Chapters starts={[0, 30, 60]} />);

        act(() => getPlayer().focus());
        fireEvent.keyDown(getPlayer(), { key: "ArrowRight", ...modifier });
        await waitFor(() => expect(getVideo().currentTime).toBe(30));

        fireEvent.keyDown(getPlayer(), { key: "ArrowRight", ...modifier });
        await waitFor(() => expect(getVideo().currentTime).toBe(60));

        fireEvent.keyDown(getPlayer(), { key: "ArrowLeft", ...modifier });
        await waitFor(() => expect(getVideo().currentTime).toBe(30));
      });
    });

    describe("off-screen time updates", () => {
      function Time() {
        const time = useMediaPlayer((state) => state.currentTime);
        return <output data-testid="time">{time}</output>;
      }

      async function expectTime(time: number) {
        await flushStore();
        await waitFor(() =>
          expect(screen.getByTestId("time")).toHaveTextContent(String(time)),
        );
      }

      async function renderPlaying() {
        await renderPlayer({}, <Time />);
        pressKey(" ");
        await screen.findByRole("button", { name: "Pause" });
        advanceMedia(3);
        await expectTime(3);
      }

      test("holds time while off screen and resyncs when it shows", async () => {
        const setIntersecting = stubIntersectionObserver();
        await renderPlaying();

        setIntersecting(false);
        advanceMedia(20);
        await expectTime(3);

        setIntersecting(true);
        await expectTime(20);
      });

      test("holds time while the tab is hidden", async () => {
        await renderPlaying();
        const hidden = vi
          .spyOn(document, "hidden", "get")
          .mockReturnValue(true);
        act(() => {
          document.dispatchEvent(new Event("visibilitychange"));
        });

        advanceMedia(20);
        await expectTime(3);

        hidden.mockReturnValue(false);
        act(() => {
          document.dispatchEvent(new Event("visibilitychange"));
        });
        await expectTime(20);
      });

      test("seeks from the media time with a hotkey while off screen", async () => {
        const setIntersecting = stubIntersectionObserver();
        await renderPlaying();

        setIntersecting(false);
        advanceMedia(20);
        pressKey("ArrowRight");

        await waitFor(() => expect(getVideo().currentTime).toBe(25));
      });
    });

    describe("indicators", () => {
      function getIndicator(slot: "seek" | "status" | "volume") {
        return document.querySelector<HTMLElement>(
          `[data-slot='media-player-${slot}-indicator']`,
        );
      }

      function stubPlayerRect() {
        vi.spyOn(getPlayer(), "getBoundingClientRect").mockReturnValue(
          DOMRect.fromRect({ x: 0, y: 0, width: 300, height: 200 }),
        );
      }

      function tapVideo(clientX: number) {
        const options = {
          pointerType: "touch",
          button: 0,
          isPrimary: true,
          clientX,
          clientY: 100,
        };
        fireEvent.pointerDown(getVideo(), options);
        fireEvent.pointerUp(getVideo(), options);
      }

      async function renderIndicators(children: React.ReactNode = null) {
        await renderPlayer(
          {},
          <>
            <MediaPlayerSeekIndicator />
            <MediaPlayerStatusIndicator />
            {children}
          </>,
        );
      }

      test("renders nothing until an input acts on the player", async () => {
        await renderIndicators();

        expect(getIndicator("seek")).not.toBeInTheDocument();
        expect(getIndicator("status")).not.toBeInTheDocument();
      });

      test("adds up repeated seeks in one direction", async () => {
        await renderIndicators();

        pressKey("l");
        await waitFor(() => expect(getVideo().currentTime).toBe(10));
        expect(getIndicator("seek")).toHaveAttribute(
          "data-direction",
          "forward",
        );
        expect(getIndicator("seek")).toHaveTextContent("10s");

        pressKey("l");
        await waitFor(() => expect(getVideo().currentTime).toBe(20));
        expect(getIndicator("seek")).toHaveTextContent("20s");

        pressKey("ArrowLeft");
        await waitFor(() => expect(getVideo().currentTime).toBe(15));
        expect(getIndicator("seek")).toHaveAttribute(
          "data-direction",
          "backward",
        );
        expect(getIndicator("seek")).toHaveTextContent("5s");
      });

      test("shows the new time after a number key seek", async () => {
        await renderIndicators();

        pressKey("5");

        await waitFor(() => expect(getVideo().currentTime).toBe(50));
        await waitFor(() =>
          expect(getIndicator("seek")).toHaveTextContent("0:50"),
        );
      });

      test("hides from screen readers, which hear the status announcer", async () => {
        await renderIndicators(<MediaPlayerVolumeIndicator />);

        pressKey("ArrowDown");
        await waitFor(() => expect(getIndicator("volume")).not.toBeNull());
        expect(getIndicator("volume")).toHaveAttribute("aria-hidden", "true");

        pressKey("l");
        await waitFor(() => expect(getIndicator("seek")).not.toBeNull());
        expect(getIndicator("seek")).toHaveAttribute("aria-hidden", "true");

        pressKey(".");
        await waitFor(() => expect(getIndicator("status")).not.toBeNull());
        expect(getIndicator("status")).toHaveAttribute("aria-hidden", "true");
      });

      test("shows pause and play from the keyboard once playback starts", async () => {
        await renderIndicators();

        pressKey(" ");
        await screen.findByRole("button", { name: "Pause" });
        expect(getIndicator("status")).not.toBeInTheDocument();
        pressKey("k");
        await screen.findByRole("button", { name: "Play" });
        act(() => {
          getVideo().currentTime = 10;
        });
        await waitFor(() => expect(getVideo().seeking).toBe(false));

        pressKey(" ");
        await waitFor(() =>
          expect(getIndicator("status")).toHaveAttribute("data-status", "play"),
        );

        pressKey("k");
        await waitFor(() =>
          expect(getIndicator("status")).toHaveAttribute(
            "data-status",
            "pause",
          ),
        );
      });

      test("labels frame steps while paused", async () => {
        await renderIndicators();

        pressKey(".");
        await waitFor(() =>
          expect(getIndicator("status")).toHaveAttribute(
            "data-status",
            "frame-forward",
          ),
        );
        expect(getIndicator("status")).toHaveTextContent("Next frame");

        pressKey(",");
        await waitFor(() =>
          expect(getIndicator("status")).toHaveTextContent("Previous frame"),
        );
      });

      test("stays closed for a frame step while playing", async () => {
        await renderIndicators();
        fireEvent.click(screen.getByRole("button", { name: "Play" }));
        await screen.findByRole("button", { name: "Pause" });

        pressKey(".");
        await flushStore();

        expect(getIndicator("status")).not.toBeInTheDocument();
      });

      test("names the chapter a chapter key jumps to", async () => {
        const modifier = /Mac|iPhone|iPad|iPod/.test(navigator.platform)
          ? { altKey: true }
          : { ctrlKey: true };
        await renderIndicators(<Chapters starts={[0, 30, 60]} />);

        act(() => getPlayer().focus());
        fireEvent.keyDown(getPlayer(), { key: "ArrowRight", ...modifier });

        await waitFor(() => expect(getVideo().currentTime).toBe(30));
        await waitFor(() =>
          expect(getIndicator("status")).toHaveAttribute(
            "data-status",
            "chapter-forward",
          ),
        );
        expect(getIndicator("status")).toHaveTextContent("Chapter at 30");
      });

      test("translates the frame step labels", async () => {
        render(
          <I18nProvider
            locale="fr"
            translations={{ indicators: { nextFrame: "Image suivante" } }}
          >
            <MediaPlayer>
              <MediaPlayerVideo src="video.mp4" />
              <MediaPlayerStatusIndicator />
            </MediaPlayer>
          </I18nProvider>,
        );
        await flushStore();

        pressKey(".");

        await waitFor(() =>
          expect(getIndicator("status")).toHaveTextContent("Image suivante"),
        );
      });

      test("seeks 10 seconds on a double tap on either side", async () => {
        await renderIndicators();
        stubPlayerRect();
        act(() => {
          getVideo().currentTime = 30;
        });
        await waitFor(() => expect(getVideo().seeking).toBe(false));

        tapVideo(280);
        tapVideo(280);
        await waitFor(() => expect(getVideo().currentTime).toBe(40));
        expect(getIndicator("seek")).toHaveAttribute(
          "data-direction",
          "forward",
        );
        expect(getIndicator("seek")).toHaveTextContent("10s");

        tapVideo(20);
        tapVideo(20);
        await waitFor(() => expect(getVideo().currentTime).toBe(30));
        expect(getIndicator("seek")).toHaveAttribute(
          "data-direction",
          "backward",
        );
      });

      test("keeps a single tap for the controls, not a seek", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
        await renderIndicators();
        stubPlayerRect();

        tapVideo(280);
        await act(async () => {
          vi.advanceTimersByTime(300);
        });

        expect(getVideo().currentTime).toBe(0);
        expect(getIndicator("seek")).not.toBeInTheDocument();
        expect(media.play).not.toHaveBeenCalled();
      });
    });

    describe("storage", () => {
      const STORAGE_KEY = "media-player-test";

      beforeEach(() => {
        vi.spyOn(
          HTMLMediaElement.prototype,
          "currentSrc",
          "get",
        ).mockImplementation(function (this: HTMLMediaElement) {
          return this.src;
        });
      });

      afterEach(() => {
        window.localStorage.clear();
      });

      function getStored() {
        return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      }

      test("restores the saved volume, mute, speed and position", async () => {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            volume: 0.4,
            muted: true,
            playbackRate: 1.5,
            time: { src: new URL("video.mp4", location.href).href, value: 42 },
          }),
        );

        await renderPlayer({ storageKey: STORAGE_KEY });

        await waitFor(() => expect(getVideo().currentTime).toBe(42));
        expect(getVideo().volume).toBe(0.4);
        expect(getVideo().muted).toBe(true);
        expect(getVideo().playbackRate).toBe(1.5);
      });

      test("restores the position when the media plays from a blob URL", async () => {
        vi.spyOn(
          HTMLMediaElement.prototype,
          "currentSrc",
          "get",
        ).mockReturnValue(`blob:${location.origin}/${crypto.randomUUID()}`);
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            time: { src: new URL("video.mp4", location.href).href, value: 42 },
          }),
        );

        await renderPlayer({ storageKey: STORAGE_KEY });

        await waitFor(() => expect(getVideo().currentTime).toBe(42));
      });

      test("keeps saving the position while the player is off screen", async () => {
        const setIntersecting = stubIntersectionObserver();
        await renderPlayer({ storageKey: STORAGE_KEY });
        pressKey(" ");
        await screen.findByRole("button", { name: "Pause" });

        setIntersecting(false);
        advanceMedia(20);
        await flushStore();

        expect(getStored().time?.value).toBe(20);
      });

      test("keeps a muted autoplay muted while restoring the volume", async () => {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ volume: 0.4, muted: false }),
        );

        render(
          <MediaPlayer storageKey={STORAGE_KEY}>
            <MediaPlayerVideo src="video.mp4" autoPlay muted />
          </MediaPlayer>,
        );
        await flushStore();

        await waitFor(() => expect(getVideo().volume).toBe(0.4));
        expect(getVideo().muted).toBe(true);
      });

      test("doesn't save or restore a position for a live stream", async () => {
        vi.spyOn(HTMLMediaElement.prototype, "duration", "get").mockReturnValue(
          Number.POSITIVE_INFINITY,
        );
        vi.spyOn(HTMLMediaElement.prototype, "seekable", "get").mockReturnValue(
          { length: 1, start: () => 0, end: () => 300 } as never,
        );
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            time: { src: new URL("video.mp4", location.href).href, value: 42 },
          }),
        );

        await renderPlayer({ storageKey: STORAGE_KEY });

        await waitFor(() => expect(getStored()).not.toHaveProperty("time"));
        expect(getVideo().currentTime).toBe(0);
      });

      test("doesn't restore a position saved for another source", async () => {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            time: { src: "https://example.com/other.mp4", value: 42 },
          }),
        );

        await renderPlayer({ storageKey: STORAGE_KEY });

        await waitFor(() =>
          expect(getStored().time).toEqual({
            src: getVideo().src,
            value: 0,
          }),
        );
        expect(getVideo().currentTime).toBe(0);
      });

      test("saves volume, mute and position changes", async () => {
        await renderPlayer({ storageKey: STORAGE_KEY });

        pressKey("ArrowDown");
        pressKey("m");
        pressKey("l");

        await waitFor(() =>
          expect(getStored()).toMatchObject({
            volume: getVideo().volume,
            muted: true,
            time: { src: getVideo().src, value: 10 },
          }),
        );
        expect(getVideo().volume).toBeLessThan(1);
      });

      test("ignores malformed values", async () => {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ volume: 4, muted: "yes", playbackRate: -1 }),
        );

        await renderPlayer({ storageKey: STORAGE_KEY });

        expect(getVideo().volume).toBe(1);
        expect(getVideo().muted).toBe(false);
        expect(getVideo().playbackRate).toBe(1);
      });

      test("keeps playing when storage throws", async () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
          throw new DOMException("Blocked", "SecurityError");
        });
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
          throw new DOMException("Full", "QuotaExceededError");
        });

        await renderPlayer({ storageKey: STORAGE_KEY });
        pressKey("m");
        fireEvent.click(screen.getByRole("button", { name: "Play" }));

        expect(media.play).toHaveBeenCalledOnce();
        expect(getVideo().muted).toBe(true);
      });

      test("doesn't touch storage without a storage key", async () => {
        const setItem = vi.spyOn(Storage.prototype, "setItem");

        await renderPlayer();
        pressKey("m");

        expect(setItem).not.toHaveBeenCalled();
      });
    });

    describe("remote playback", () => {
      function stubRemote(isAvailable: boolean) {
        const remote = Object.assign(new EventTarget(), {
          state: "disconnected" as RemotePlaybackState,
          watchAvailability: vi.fn(
            async (callback: (available: boolean) => void) => {
              callback(isAvailable);
              return 1;
            },
          ),
          cancelWatchAvailability: vi.fn(async () => {}),
          prompt: vi.fn(async () => {}),
        });
        Object.defineProperty(HTMLMediaElement.prototype, "remote", {
          configurable: true,
          get: () => remote,
        });
        return remote;
      }

      function stubAirPlay() {
        vi.stubGlobal("WebKitPlaybackTargetAvailabilityEvent", Event);
        Object.defineProperty(
          HTMLMediaElement.prototype,
          "webkitCurrentPlaybackTargetIsWireless",
          { configurable: true, get: () => false },
        );
      }

      function setAirPlayAvailability(availability: string) {
        act(() => {
          getVideo().dispatchEvent(
            Object.assign(
              new Event("webkitplaybacktargetavailabilitychanged"),
              {
                availability,
              },
            ),
          );
        });
      }

      afterEach(() => {
        Reflect.deleteProperty(HTMLMediaElement.prototype, "remote");
        Reflect.deleteProperty(
          HTMLMediaElement.prototype,
          "webkitCurrentPlaybackTargetIsWireless",
        );
      });

      async function renderRemotePlayer() {
        await renderPlayer(
          {},
          <>
            <MediaPlayerAirPlay />
            <MediaPlayerCast />
          </>,
        );
      }

      test("renders neither button without remote playback", async () => {
        await renderRemotePlayer();

        expect(
          document.querySelector("[data-slot='media-player-airplay']"),
        ).not.toBeInTheDocument();
        expect(
          document.querySelector("[data-slot='media-player-cast']"),
        ).not.toBeInTheDocument();
      });

      test("shows AirPlay once a receiver is available and prompts on click", async () => {
        const remote = stubRemote(false);
        stubAirPlay();
        await renderRemotePlayer();

        expect(
          screen.queryByRole("button", { name: "Start AirPlay" }),
        ).not.toBeInTheDocument();

        setAirPlayAvailability("available");
        fireEvent.click(
          await screen.findByRole("button", { name: "Start AirPlay" }),
        );

        await waitFor(() => expect(remote.prompt).toHaveBeenCalledTimes(1));
        expect(
          screen.queryByRole("button", { name: "Start casting" }),
        ).not.toBeInTheDocument();

        setAirPlayAvailability("not-available");

        await waitFor(() =>
          expect(
            screen.queryByRole("button", { name: "Start AirPlay" }),
          ).not.toBeInTheDocument(),
        );
      });

      test("hides Cast outside Chromium", async () => {
        stubRemote(true);
        await renderRemotePlayer();

        expect(
          screen.queryByRole("button", { name: "Start casting" }),
        ).not.toBeInTheDocument();
      });

      test("hides Cast while no receiver is available", async () => {
        vi.stubGlobal("chrome", {});
        stubRemote(false);
        await renderRemotePlayer();

        expect(
          screen.queryByRole("button", { name: "Start casting" }),
        ).not.toBeInTheDocument();
      });

      test("shows Cast when a receiver is available and prompts on click", async () => {
        vi.stubGlobal("chrome", {});
        const remote = stubRemote(true);
        await renderRemotePlayer();

        const cast = await screen.findByRole("button", {
          name: "Start casting",
        });
        expect(cast).toHaveAttribute("data-cast-state", "disconnected");
        expect(
          screen.queryByRole("button", { name: "Start AirPlay" }),
        ).not.toBeInTheDocument();

        fireEvent.click(cast);

        await waitFor(() => expect(remote.prompt).toHaveBeenCalledTimes(1));
      });

      test("keeps Cast while connected so casting can stop", async () => {
        vi.stubGlobal("chrome", {});
        const remote = stubRemote(true);
        await renderRemotePlayer();
        await screen.findByRole("button", { name: "Start casting" });

        act(() => {
          remote.state = "connected";
          remote.dispatchEvent(new Event("connect"));
        });

        const cast = await screen.findByRole("button", {
          name: "Stop casting",
        });
        expect(cast).toHaveAttribute("data-cast-state", "connected");
      });

      test("translates the Cast label", async () => {
        vi.stubGlobal("chrome", {});
        stubRemote(true);
        render(
          <I18nProvider
            locale="fr"
            translations={{ cast: { start: "Caster" } }}
          >
            <MediaPlayer>
              <MediaPlayerVideo src="video.mp4" />
              <MediaPlayerControls>
                <MediaPlayerCast />
              </MediaPlayerControls>
            </MediaPlayer>
          </I18nProvider>,
        );
        await flushStore();

        expect(
          await screen.findByRole("button", { name: "Caster" }),
        ).toBeInTheDocument();
      });

      test("doesn't cast while the player is disabled", async () => {
        vi.stubGlobal("chrome", {});
        const remote = stubRemote(true);
        await renderPlayer({ disabled: true }, <MediaPlayerCast />);

        fireEvent.click(
          await screen.findByRole("button", { name: "Start casting" }),
        );
        await flushStore();

        expect(remote.prompt).not.toHaveBeenCalled();
      });
    });

    describe("audio tracks", () => {
      function createAudioTrack(language: string, enabled = false) {
        return {
          id: language,
          kind: "main",
          label: new Intl.DisplayNames(["en"], { type: "language" }).of(
            language,
          ),
          language,
          enabled,
        };
      }

      function stubAudioTracks(languages: string[]) {
        const tracks = languages.map((language, index) =>
          createAudioTrack(language, index === 0),
        );
        const list = Object.assign(new EventTarget(), {
          get length() {
            return tracks.length;
          },
          *[Symbol.iterator]() {
            yield* tracks;
          },
        });
        vi.spyOn(
          HTMLMediaElement.prototype,
          "audioTracks",
          "get",
        ).mockReturnValue(list as never);
        return { tracks, list };
      }

      test("switches the audio track from the settings menu", async () => {
        const user = userEvent.setup({ pointerEventsCheck: 0 });
        const { tracks } = stubAudioTracks(["en", "it"]);
        await renderPlayer({}, <MediaPlayerSettings />);

        await user.click(screen.getByRole("button", { name: "Settings" }));
        await user.click(
          await screen.findByRole("menuitem", { name: "Audio, English" }),
        );
        fireEvent.click(
          await screen.findByRole("menuitemradio", { name: "Italian" }),
        );

        await waitFor(() =>
          expect(tracks.map((track) => track.enabled)).toEqual([false, true]),
        );
      });

      test("hides the audio submenu when every track has the same label", async () => {
        const user = userEvent.setup({ pointerEventsCheck: 0 });
        const { tracks } = stubAudioTracks(["en", "en"]);
        tracks[1] = { ...createAudioTrack("en"), id: "en-2" };
        await renderPlayer({}, <MediaPlayerSettings />);

        await user.click(screen.getByRole("button", { name: "Settings" }));
        await screen.findByRole("menu");

        expect(
          screen.queryByRole("menuitem", { name: /^Audio/ }),
        ).not.toBeInTheDocument();
      });

      test("shows the audio submenu once a second track arrives", async () => {
        const user = userEvent.setup({ pointerEventsCheck: 0 });
        const { tracks, list } = stubAudioTracks(["en"]);
        await renderPlayer({}, <MediaPlayerSettings />);

        await user.click(screen.getByRole("button", { name: "Settings" }));
        await screen.findByRole("menu");

        expect(
          screen.queryByRole("menuitem", { name: /^Audio/ }),
        ).not.toBeInTheDocument();

        const track = createAudioTrack("it");
        tracks.push(track);
        act(() => {
          list.dispatchEvent(Object.assign(new Event("addtrack"), { track }));
        });

        expect(
          await screen.findByRole("menuitem", { name: "Audio, English" }),
        ).toBeInTheDocument();
      });

      test("keeps player hotkeys off while a controlled menu is open in fullscreen", async () => {
        Object.defineProperty(document, "fullscreenElement", {
          configurable: true,
          get: () => document.querySelector("[data-slot='media-player']"),
        });

        try {
          await renderPlayer({}, <MediaPlayerSettings open />);
          const item = await screen.findByRole("menuitem", {
            name: /^Playback rate/,
          });
          expect(getPlayer()).toContainElement(item);

          fireEvent.keyDown(item, { key: "r" });
          expect(getVideo().loop).toBe(false);
        } finally {
          Reflect.deleteProperty(document, "fullscreenElement");
        }
      });

      test("keeps player hotkeys off while a menu is open in fullscreen", async () => {
        const user = userEvent.setup({ pointerEventsCheck: 0 });
        await renderPlayer({}, <MediaPlayerSettings />);
        Object.defineProperty(document, "fullscreenElement", {
          configurable: true,
          get: () => getPlayer(),
        });
        act(() => {
          document.dispatchEvent(new Event("fullscreenchange"));
        });

        try {
          await user.click(screen.getByRole("button", { name: "Settings" }));
          const item = await screen.findByRole("menuitem", {
            name: /^Playback rate/,
          });
          expect(getPlayer()).toContainElement(item);

          fireEvent.keyDown(item, { key: "m" });
          expect(getVideo().muted).toBe(false);

          await user.keyboard("{Escape}");
          await waitFor(() =>
            expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
          );
          pressKey("m");
          await waitFor(() => expect(getVideo().muted).toBe(true));
        } finally {
          Reflect.deleteProperty(document, "fullscreenElement");
        }
      });
    });
  },
);

describe.each(STYLES.map((style) => style.name))("style-%s.css", (style) => {
  const rules = getRules(
    readFileSync(
      path.join(import.meta.dirname, `../styles/style-${style}.css`),
      "utf8",
    ),
  );

  test("moves the indicators only when motion is allowed", () => {
    for (const name of [
      "cn-media-player-seek-indicator",
      "cn-media-player-status-indicator",
    ]) {
      const utilities = (rules.get(name) ?? "").split(/\s+/);
      const moving = utilities.filter((utility) =>
        /(starting|ending)-style:.*(scale|translate)/.test(utility),
      );

      expect(moving.length).toBeGreaterThan(0);
      for (const utility of moving) {
        expect(utility).toMatch(/^motion-safe:/);
      }
    }
  });

  test("doesn't shift the seek preview off the pointer", () => {
    const preview = rules.get("cn-media-player-seek-preview") ?? "";

    expect(preview).not.toMatch(/(^|[\s:])-?translate-(x-)?[^y\s]/);
  });
});
