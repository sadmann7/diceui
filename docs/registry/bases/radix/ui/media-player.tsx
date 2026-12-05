"use client";

import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import {
  AirPlayButton,
  BufferingIndicator,
  CaptionsButton,
  CastButton,
  Container,
  Controls,
  createPlayer,
  type DeriveCustomStatus,
  Dialog,
  ErrorDialog,
  FullscreenButton,
  Gesture,
  Hotkey,
  isMediaSeekCapable,
  type MediaResolution,
  type MediaTextTrack,
  MuteButton,
  PiPButton,
  PlayButton,
  SeekButton,
  SeekIndicator,
  Slider,
  StatusAnnouncer,
  StatusIndicator,
  Time,
  TimeSlider,
  Tooltip,
  useAudioTrackOptions,
  useCaptionsOptions,
  useContainer,
  useHotkey,
  useHotkeyShortcut,
  usePlaybackRateOptions,
  useQualityOptions,
  useTranslator,
  VolumeIndicator,
  VolumeSlider,
} from "@videojs/react";
import { Audio } from "@videojs/react/audio";
import { Video, videoFeatures } from "@videojs/react/video";
import { cn } from "cn";
import {
  Direction as DirectionPrimitive,
  DropdownMenu as DropdownMenuPrimitive,
  Slot as SlotPrimitive,
} from "radix-ui";
import * as React from "react";

import { Button } from "@/registry/bases/radix/ui/button";
import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/registry/bases/radix/ui/dropdown-menu";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "MediaPlayer";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const SEEK_STEP_SHORT = 5;
const SEEK_STEP_LONG = 10;
const DEFAULT_FRAME_DURATION = 1 / 30;
const FRAME_SAMPLES = 8;
const CHAPTER_START_TOLERANCE = 0.1;
const CHAPTER_RESTART_TIME = 1;
const FLOATING_MENU_SIDE_OFFSET = 10;
const MENU_COLLISION_PADDING = 8;
const TIME_UPDATE_STEPS = 1000;

const playbackRatesCache = new Map<string, number[]>();

const {
  Player,
  usePlayer: useMediaPlayer,
  useMedia,
} = createPlayer({
  features: videoFeatures.map(getSteadyFeature) as typeof videoFeatures,
  displayName: ROOT_NAME,
});

type Feature = (typeof videoFeatures)[number];

interface FeatureContext {
  target: { media: Partial<HTMLMediaElement>; container?: Element | null };
  signal: AbortSignal;
  get: () => Record<string, unknown>;
  set: (patch: Record<string, unknown>) => void;
}

interface FeatureParts {
  name: string;
  attach?: (context: FeatureContext) => void;
  derived?: Record<string, (context: unknown) => unknown>;
}

// Video.js 10.7 writes currentTime every animation frame and rebuilds playbackRates on every read, which re-renders subscribers each frame.
// Reading the media as paused keeps the time feature on timeupdate events instead of its frame loop.
function getSteadyFeature(feature: Feature): Feature {
  const { name, attach, derived } = feature as unknown as FeatureParts;

  if (name === "time" && attach) {
    return {
      ...feature,
      attach: (context: FeatureContext) => {
        const { media, container } = context.target;
        const eventDrivenMedia = new Proxy(media, {
          get: (target, key) => {
            if (key === "paused") return true;
            const value = Reflect.get(target, key);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
        const visibility = watchVisibility(container, context.signal, () => {
          const state = context.get();
          if (state.seeking || media.currentTime === undefined) return;
          const patch = { currentTime: media.currentTime };
          if (hasVisibleTimeChange(patch, state, true)) context.set(patch);
        });

        return attach({
          ...context,
          target: { ...context.target, media: eventDrivenMedia },
          set: (patch) => {
            const isPlaying = !media.paused && !media.ended && !media.seeking;
            if (
              isPlaying &&
              !hasVisibleTimeChange(patch, context.get(), visibility.isVisible)
            ) {
              return;
            }
            context.set(patch);
          },
        });
      },
    };
  }

  if (name === "playbackRate" && derived?.playbackRates) {
    const getPlaybackRates = derived.playbackRates;

    return {
      ...feature,
      derived: {
        ...derived,
        playbackRates: (context: unknown) => {
          const rates = getPlaybackRates(context) as number[];
          const key = rates.join();
          const cachedRates = playbackRatesCache.get(key);
          if (cachedRates) return cachedRates;
          playbackRatesCache.set(key, rates);
          return rates;
        },
      },
    } as unknown as Feature;
  }

  return feature;
}

function watchVisibility(
  container: Element | null | undefined,
  signal: AbortSignal,
  onSync: () => void,
) {
  const visibility = { isVisible: !document.hidden };
  let isIntersecting = true;

  function update() {
    const isVisible = isIntersecting && !document.hidden;
    if (isVisible === visibility.isVisible) return;
    visibility.isVisible = isVisible;
    onSync();
  }

  document.addEventListener("visibilitychange", update, { signal });

  if (!container || typeof IntersectionObserver === "undefined") {
    return visibility;
  }

  const observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    if (!entry) return;
    isIntersecting = entry.isIntersecting;
    update();
  });
  observer.observe(container);
  signal.addEventListener("abort", () => observer.disconnect(), {
    once: true,
  });

  // Intersection reports arrive after paint, so a player scrolled into view would show one stale frame without this.
  document.addEventListener(
    "scroll",
    () => {
      if (visibility.isVisible || document.hidden) return;
      const rect = container.getBoundingClientRect();
      if (
        rect.bottom > 0 &&
        rect.right > 0 &&
        rect.top < window.innerHeight &&
        rect.left < window.innerWidth
      ) {
        onSync();
      }
    },
    { capture: true, passive: true, signal },
  );
  container.addEventListener(
    "keydown",
    () => {
      if (!visibility.isVisible) onSync();
    },
    { capture: true, signal },
  );

  return visibility;
}

function hasVisibleTimeChange(
  patch: Record<string, unknown>,
  state: Record<string, unknown>,
  isVisible: boolean,
) {
  for (const key of Object.keys(patch)) {
    if (key !== "currentTime" && !Object.is(patch[key], state[key]))
      return true;
  }

  if (!isVisible) return false;

  const nextTime = Number(patch.currentTime);
  const currentTime = Number(state.currentTime);
  const step = Number(state.duration) / TIME_UPDATE_STEPS;

  return (
    Math.floor(nextTime) !== Math.floor(currentTime) ||
    Math.abs(nextTime - currentTime) >= step
  );
}

type Direction = "ltr" | "rtl";

interface DivProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
}

interface ButtonProps extends Omit<
  React.ComponentProps<typeof Button>,
  "color"
> {
  asChild?: boolean;
}

interface MediaPlayerContextValue {
  dir: Direction;
  disabled: boolean;
  autoHide: boolean;
  showTooltip: boolean;
  tooltipSideOffset: number;
  isHotkeyLocked: boolean;
  lockHotkeys: () => () => void;
}

const MediaPlayerContext = React.createContext<MediaPlayerContextValue | null>(
  null,
);

function useMediaPlayerContext(consumerName: string) {
  const context = React.useContext(MediaPlayerContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface MediaPlayerProps extends React.ComponentProps<typeof Container> {
  label?: string;
  dir?: Direction;
  speeds?: number[];
  autoHide?: boolean;
  disabled?: boolean;
  showTooltip?: boolean;
  tooltipDelayDuration?: number;
  tooltipSideOffset?: number;
  storageKey?: string;
}

function MediaPlayer(props: MediaPlayerProps) {
  const {
    label,
    dir: dirProp,
    storageKey,
    speeds = SPEEDS,
    autoHide = false,
    disabled = false,
    showTooltip = true,
    tooltipDelayDuration = 600,
    tooltipSideOffset = FLOATING_MENU_SIDE_OFFSET,
    className,
    children,
    ...rootProps
  } = props;

  const dir = DirectionPrimitive.useDirection(dirProp);
  const [hotkeyLockCount, setHotkeyLockCount] = React.useState(0);

  const isHotkeyLocked = hotkeyLockCount > 0;

  const lockHotkeys = React.useCallback(() => {
    setHotkeyLockCount((count) => count + 1);
    return () => setHotkeyLockCount((count) => count - 1);
  }, []);

  return (
    <Player defaultPlaybackRates={speeds}>
      <MediaPlayerContext.Provider
        value={{
          dir,
          disabled,
          autoHide,
          showTooltip,
          tooltipSideOffset,
          isHotkeyLocked,
          lockHotkeys,
        }}
      >
        <Container
          aria-label={label}
          aria-disabled={disabled || undefined}
          data-disabled={disabled ? "" : undefined}
          data-slot="media-player"
          dir={dir}
          {...rootProps}
          className={cn("cn-media-player dark", className)}
        >
          <Tooltip.Provider delay={tooltipDelayDuration}>
            {children}
          </Tooltip.Provider>
          <MediaPlayerHotkeys disabled={disabled || isHotkeyLocked} />
          {storageKey && <MediaPlayerStorage storageKey={storageKey} />}
          <StatusAnnouncer className="sr-only" />
        </Container>
      </MediaPlayerContext.Provider>
    </Player>
  );
}

interface StoredCaptions {
  language: string;
  label: string;
}

interface StoredPreferences {
  volume?: number;
  muted?: boolean;
  playbackRate?: number;
  captions?: StoredCaptions | null;
  time?: { src: string; value: number };
}

function MediaPlayerStorage({ storageKey }: { storageKey: string }) {
  const store = useMediaPlayer();
  const media = useMedia();

  React.useEffect(() => {
    const saved = readPreferences(storageKey);
    let lastWrite = "";
    let hasRestoredVolume = false;
    let restoredSrc: string | null = null;
    let restoredCaptionsSrc: string | null = null;

    function onStateChange() {
      if (!store.target || !media) return;
      const state = store.state;
      const src = getSourceKey(media, state.currentSrc);
      const subtitles = state.textTrackList.filter(isSubtitlesTrack);
      const isLive = getIsLive(media);

      if (!hasRestoredVolume) {
        hasRestoredVolume = true;
        if (state.autoplay && state.muted) {
          if (saved.volume !== undefined && "volume" in media) {
            media.volume = saved.volume;
          }
        } else {
          if (saved.volume !== undefined) store.setVolume(saved.volume);
          if (saved.muted !== undefined) store.setMuted(saved.muted);
        }
      }

      if (restoredSrc !== src && state.duration > 0) {
        restoredSrc = src;
        if (saved.playbackRate !== undefined) {
          store.setPlaybackRate(saved.playbackRate);
        }
        const time = saved.time?.src === src ? saved.time.value : 0;
        if (!isLive && time > 0 && time < state.duration - 1) {
          void store.seek(time);
        }
      }

      if (
        restoredCaptionsSrc !== src &&
        state.duration > 0 &&
        subtitles.length > 0
      ) {
        restoredCaptionsSrc = src;
        if (saved.captions !== undefined) {
          store.selectSubtitlesTrack(
            findSubtitlesTrack(subtitles, saved.captions)?.id ?? null,
          );
        }
        return;
      }

      saved.volume = state.volume;
      saved.muted = state.muted;

      if (restoredSrc === src) {
        saved.playbackRate = state.playbackRate;
        if (state.ended || isLive) {
          delete saved.time;
        } else if (!state.seeking) {
          saved.time = {
            src,
            value: Math.floor(getMediaTime(media, state.currentTime)),
          };
        }
      }

      if (restoredCaptionsSrc === src) {
        const showing = subtitles.find((track) => track.mode === "showing");
        saved.captions = showing
          ? { language: showing.language, label: showing.label }
          : null;
      }

      const value = JSON.stringify(saved);
      if (value === lastWrite) return;
      lastWrite = value;
      writePreferences(storageKey, value);
    }

    onStateChange();
    const mediaEvents: EventTarget | null = media;
    mediaEvents?.addEventListener("timeupdate", onStateChange);
    const unsubscribe = store.subscribe(onStateChange);
    return () => {
      unsubscribe();
      mediaEvents?.removeEventListener("timeupdate", onStateChange);
    };
  }, [store, media, storageKey]);

  return null;
}

// The store reports a live stream's seekable end as its duration.
function getIsLive(media: object) {
  return "duration" in media && media.duration === Number.POSITIVE_INFINITY;
}

// Streaming engines play from a `blob:` URL that changes on every load.
function getSourceKey(media: object, currentSrc: string) {
  const src = "src" in media && typeof media.src === "string" ? media.src : "";
  return src && !src.startsWith("blob:") ? src : currentSrc;
}

function isSubtitlesTrack(track: MediaTextTrack) {
  return track.kind === "captions" || track.kind === "subtitles";
}

function findSubtitlesTrack(
  tracks: MediaTextTrack[],
  captions: StoredCaptions | null,
) {
  if (!captions) return undefined;
  return (
    tracks.find(
      (track) =>
        track.language === captions.language && track.label === captions.label,
    ) ?? tracks.find((track) => track.language === captions.language)
  );
}

function readPreferences(storageKey: string): StoredPreferences {
  try {
    const value: unknown = JSON.parse(
      window.localStorage.getItem(storageKey) ?? "{}",
    );
    if (!isRecord(value)) return {};

    const preferences: StoredPreferences = {};
    if (isFraction(value.volume)) preferences.volume = value.volume;
    if (typeof value.muted === "boolean") preferences.muted = value.muted;
    if (isPositiveNumber(value.playbackRate)) {
      preferences.playbackRate = value.playbackRate;
    }
    if (value.captions === null) preferences.captions = null;
    if (
      isRecord(value.captions) &&
      typeof value.captions.language === "string" &&
      typeof value.captions.label === "string"
    ) {
      preferences.captions = {
        language: value.captions.language,
        label: value.captions.label,
      };
    }
    if (
      isRecord(value.time) &&
      typeof value.time.src === "string" &&
      isPositiveNumber(value.time.value)
    ) {
      preferences.time = { src: value.time.src, value: value.time.value };
    }
    return preferences;
  } catch {
    return {};
  }
}

// Storage throws when it's blocked, full, or disabled by the browser.
function writePreferences(storageKey: string, value: string) {
  try {
    window.localStorage.setItem(storageKey, value);
  } catch {}
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFraction(value: unknown): value is number {
  return typeof value === "number" && value >= 0 && value <= 1;
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function MediaPlayerHotkeys({ disabled }: { disabled: boolean }) {
  useFrameStep(disabled);
  useChapterJump(disabled);

  return (
    <>
      <Hotkey disabled={disabled} keys="Space" action="togglePaused" />
      <Hotkey disabled={disabled} keys="k" action="togglePaused" />
      <Hotkey disabled={disabled} keys="m" action="toggleMuted" />
      <Hotkey disabled={disabled} keys="f" action="toggleFullscreen" />
      <Hotkey disabled={disabled} keys="c" action="toggleSubtitles" />
      <Hotkey disabled={disabled} keys="p" action="togglePictureInPicture" />
      <Hotkey
        disabled={disabled}
        keys="ArrowLeft"
        action="seekStep"
        value={-SEEK_STEP_SHORT}
      />
      <Hotkey
        disabled={disabled}
        keys="ArrowRight"
        action="seekStep"
        value={SEEK_STEP_SHORT}
      />
      <Hotkey
        disabled={disabled}
        keys="j"
        action="seekStep"
        value={-SEEK_STEP_LONG}
      />
      <Hotkey
        disabled={disabled}
        keys="l"
        action="seekStep"
        value={SEEK_STEP_LONG}
      />
      <Hotkey disabled={disabled} keys="ArrowUp" action="volumeStep" />
      <Hotkey disabled={disabled} keys="ArrowDown" action="volumeStep" />
      <Hotkey disabled={disabled} keys="0-9" action="seekToPercent" />
      <Hotkey
        disabled={disabled}
        keys="Home"
        action="seekToPercent"
        value={0}
      />
      <Hotkey
        disabled={disabled}
        keys="End"
        action="seekToPercent"
        value={100}
      />
      <Hotkey disabled={disabled} keys=">" action="speedUp" />
      <Hotkey disabled={disabled} keys="<" action="speedDown" />
    </>
  );
}

interface FrameClock {
  frameDuration: number | null;
  mediaTime: number | null;
  video: HTMLVideoElement | null;
}

function useFrameStep(disabled: boolean) {
  const store = useMediaPlayer();
  const media = useMedia();
  const container = useContainer();
  const clockRef = React.useRef<FrameClock>({
    frameDuration: null,
    mediaTime: null,
    video: null,
  });

  React.useEffect(() => {
    const video = media ? (container?.querySelector("video") ?? null) : null;
    const clock: FrameClock = {
      frameDuration: null,
      mediaTime: null,
      video,
    };
    clockRef.current = clock;
    if (!video || typeof video.requestVideoFrameCallback !== "function") return;

    const controller = new AbortController();
    let handle: number | null = null;
    let previous: VideoFrameCallbackMetadata | null = null;
    let samples = 0;

    function onFrame(_now: number, frame: VideoFrameCallbackMetadata) {
      handle = null;
      clock.mediaTime = frame.mediaTime;
      if (!video || video.paused) return;

      // Above 1x the display drops frames, so presented frames undercount decoded ones.
      if (
        video.playbackRate <= 1 &&
        previous &&
        frame.presentedFrames > previous.presentedFrames &&
        frame.mediaTime > previous.mediaTime
      ) {
        const frameDuration =
          (frame.mediaTime - previous.mediaTime) /
          (frame.presentedFrames - previous.presentedFrames);
        clock.frameDuration = Math.min(
          clock.frameDuration ?? frameDuration,
          frameDuration,
        );
        samples++;
      }
      previous = frame;
      if (samples < FRAME_SAMPLES) watch();
    }

    function watch() {
      if (video && handle === null) {
        handle = video.requestVideoFrameCallback(onFrame);
      }
    }

    function onSourceChange() {
      clock.frameDuration = null;
      clock.mediaTime = null;
      samples = 0;
    }

    function onDiscontinuity() {
      previous = null;
      watch();
    }

    watch();
    const options = { signal: controller.signal };
    video.addEventListener("loadstart", onSourceChange, options);
    video.addEventListener("play", onDiscontinuity, options);
    video.addEventListener("seeking", onDiscontinuity, options);

    return () => {
      controller.abort();
      if (handle !== null) video.cancelVideoFrameCallback(handle);
    };
  }, [container, media]);

  function onFrameStep(direction: number) {
    const { paused, duration } = store.state;
    if (!paused || !store.target) return;

    const clock = clockRef.current;
    const frameDuration = clock.frameDuration ?? DEFAULT_FRAME_DURATION;
    const currentTime = clock.video?.currentTime ?? store.state.currentTime;
    const mediaTime = clock.mediaTime;
    // Seeking to the middle of a frame keeps float error from landing on the frame before.
    const time =
      mediaTime !== null && Math.abs(currentTime - mediaTime) < frameDuration
        ? mediaTime + frameDuration * (direction > 0 ? 1.5 : -0.5)
        : currentTime + frameDuration * direction;

    clock.mediaTime = null;
    void store.seek(Math.min(Math.max(time, 0), duration));
  }

  useHotkey({
    keys: ",",
    action: "frameStep",
    value: -1,
    disabled,
    onActivate: () => onFrameStep(-1),
  });
  useHotkey({
    keys: ".",
    action: "frameStep",
    value: 1,
    disabled,
    onActivate: () => onFrameStep(1),
  });
}

function useChapterJump(disabled: boolean) {
  const store = useMediaPlayer();
  const media = useMedia();
  const hasChapters = useMediaPlayer((state) => state.chaptersCues.length > 1);
  const modifier = useIsMac() ? "Alt" : "Ctrl";

  function onChapterJump(direction: number) {
    const cue = findChapterCue(
      store.state.chaptersCues,
      getMediaTime(media, store.state.currentTime),
      direction,
    );
    if (cue) void store.seek(cue.startTime);
  }

  useHotkey({
    keys: `${modifier}+ArrowLeft`,
    action: "seekChapter",
    value: -1,
    disabled: disabled || !hasChapters,
    onActivate: () => onChapterJump(-1),
  });
  useHotkey({
    keys: `${modifier}+ArrowRight`,
    action: "seekChapter",
    value: 1,
    disabled: disabled || !hasChapters,
    onActivate: () => onChapterJump(1),
  });
}

function getMediaTime(media: object | null, fallback: number) {
  return media &&
    "currentTime" in media &&
    typeof media.currentTime === "number"
    ? media.currentTime
    : fallback;
}

function findChapterCue<Cue extends { startTime: number }>(
  cues: Cue[],
  currentTime: number,
  direction: number,
) {
  if (direction > 0) {
    return cues.find(
      (cue) => cue.startTime > currentTime + CHAPTER_START_TOLERANCE,
    );
  }
  const previous = cues.filter(
    (cue) => cue.startTime < currentTime - CHAPTER_RESTART_TIME,
  );
  return previous[previous.length - 1];
}

function subscribeToPlatform() {
  return () => {};
}

function getIsMac() {
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}

function getIsMacOnServer() {
  return false;
}

function useIsMac() {
  return React.useSyncExternalStore(
    subscribeToPlatform,
    getIsMac,
    getIsMacOnServer,
  );
}

interface AutoResolutionSource {
  maxAutoResolution?: MediaResolution;
}

function hasAutoResolutionSource(
  media: object | null,
): media is { source: AutoResolutionSource | null } {
  return !!media && "source" in media && "videoRenditions" in media;
}

function applyMaxAutoResolution(
  media: object | null,
  maxAutoResolution: MediaResolution | null,
  applied: MediaResolution | null,
) {
  if (!hasAutoResolutionSource(media) || !media.source) return applied;

  const current = media.source.maxAutoResolution;
  const isOwnCap = current === undefined || current === applied;
  const next = maxAutoResolution ?? undefined;

  if (!isOwnCap || current === next) return applied;

  media.source = { ...media.source, maxAutoResolution: next };
  return maxAutoResolution;
}

function useMaxAutoResolution(maxAutoResolution: MediaResolution | null) {
  const media = useMedia();
  const appliedRef = React.useRef<MediaResolution | null>(null);

  // The adapter writes its own `source` prop on every commit, so the cap is checked after each one.
  useIsoLayoutEffect(() => {
    appliedRef.current = applyMaxAutoResolution(
      media,
      maxAutoResolution,
      appliedRef.current,
    );
  });
}

interface MediaPlayerVideoProps extends React.ComponentProps<typeof Video> {
  maxAutoResolution?: MediaResolution | null;
  asChild?: boolean;
}

function MediaPlayerVideo(props: MediaPlayerVideoProps) {
  const {
    maxAutoResolution = "720p",
    asChild,
    className,
    ...videoProps
  } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerVideo");

  useMaxAutoResolution(maxAutoResolution);

  const VideoPrimitive = asChild ? SlotPrimitive.Slot : Video;

  return (
    <>
      <VideoPrimitive
        data-slot="media-player-video"
        playsInline
        {...videoProps}
        className={cn("cn-media-player-video", className)}
      />
      <Gesture
        disabled={disabled}
        type="tap"
        action="togglePaused"
        pointer="mouse"
      />
      <Gesture
        disabled={disabled}
        type="tap"
        action="toggleControls"
        pointer="touch"
      />
      <Gesture
        disabled={disabled}
        type="doubletap"
        action="seekStep"
        value={-SEEK_STEP_LONG}
        region="left"
      />
      <Gesture
        disabled={disabled}
        type="doubletap"
        action="toggleFullscreen"
        region="center"
      />
      <Gesture
        disabled={disabled}
        type="doubletap"
        action="seekStep"
        value={SEEK_STEP_LONG}
        region="right"
      />
    </>
  );
}

interface MediaPlayerAudioProps extends React.ComponentProps<typeof Audio> {
  asChild?: boolean;
}

function MediaPlayerAudio(props: MediaPlayerAudioProps) {
  const { asChild, ...audioProps } = props;

  const AudioPrimitive = asChild ? SlotPrimitive.Slot : Audio;

  return <AudioPrimitive data-slot="media-player-audio" {...audioProps} />;
}

function MediaPlayerControls(props: DivProps) {
  const { asChild, className, ...controlsProps } = props;

  const { autoHide, dir } = useMediaPlayerContext("MediaPlayerControls");

  return (
    <Controls.Root visibility={autoHide ? "auto" : "always"}>
      <Controls.Content
        data-slot="media-player-controls"
        dir={dir}
        render={asChild ? <SlotPrimitive.Slot /> : undefined}
        className={cn(
          "cn-media-player-controls dark @container/media-player-controls",
          className,
        )}
        {...controlsProps}
      />
    </Controls.Root>
  );
}

function MediaPlayerControlsOverlay(props: DivProps) {
  const { asChild, className, ...overlayProps } = props;

  return (
    <Controls.Backdrop
      data-slot="media-player-controls-overlay"
      render={asChild ? <SlotPrimitive.Slot /> : undefined}
      className={cn("cn-media-player-controls-overlay", className)}
      {...overlayProps}
    />
  );
}

interface MediaPlayerLoadingProps extends DivProps {
  delayMs?: number;
}

function MediaPlayerLoading(props: MediaPlayerLoadingProps) {
  const {
    delayMs = 500,
    asChild,
    className,
    children,
    ...loadingProps
  } = props;

  return (
    <BufferingIndicator
      delay={delayMs}
      data-slot="media-player-loading"
      render={asChild ? <SlotPrimitive.Slot /> : undefined}
      className={cn("cn-media-player-loading", className)}
      {...loadingProps}
    >
      {children ?? (
        <IconPlaceholder
          lucide="Loader2Icon"
          tabler="IconLoader2"
          hugeicons="Loading03Icon"
          phosphor="SpinnerIcon"
          remixicon="RiLoader4Line"
          className="cn-media-player-loading-icon"
        />
      )}
    </BufferingIndicator>
  );
}

interface MediaPlayerErrorProps extends React.ComponentProps<"div"> {
  label?: React.ReactNode;
  description?: React.ReactNode;
}

function MediaPlayerError(props: MediaPlayerErrorProps) {
  const { label, description, className, children, ...errorProps } = props;

  return (
    <ErrorDialog.Root>
      <ErrorDialog.Popup
        data-slot="media-player-error"
        className={cn(
          "cn-media-player-error @container/media-player-error",
          className,
        )}
        {...errorProps}
      >
        {children ?? (
          <>
            <IconPlaceholder
              lucide="AlertTriangleIcon"
              tabler="IconAlertTriangle"
              hugeicons="Alert02Icon"
              phosphor="WarningIcon"
              remixicon="RiAlertLine"
              className="cn-media-player-error-icon"
            />
            <ErrorDialog.Title className={cn("cn-media-player-error-title")}>
              {label}
            </ErrorDialog.Title>
            <ErrorDialog.Description
              className={cn("cn-media-player-error-description")}
            >
              {description}
            </ErrorDialog.Description>
            <ErrorDialog.Close
              render={<Button type="button" variant="secondary" size="sm" />}
            />
          </>
        )}
      </ErrorDialog.Popup>
    </ErrorDialog.Root>
  );
}

function MediaPlayerVolumeIndicator(props: React.ComponentProps<"div">) {
  const { className, ...indicatorProps } = props;

  return (
    <VolumeIndicator.Root
      aria-hidden="true"
      data-slot="media-player-volume-indicator"
      className={cn("cn-media-player-volume-indicator", className)}
      {...indicatorProps}
    >
      <VolumeIndicator.Fill
        className={cn("cn-media-player-volume-indicator-fill")}
      />
      <VolumeIndicator.Value
        className={cn("cn-media-player-volume-indicator-value")}
      />
    </VolumeIndicator.Root>
  );
}

function MediaPlayerSeekIndicator(props: React.ComponentProps<"div">) {
  const { className, ...indicatorProps } = props;

  return (
    <SeekIndicator.Root
      aria-hidden="true"
      data-slot="media-player-seek-indicator"
      className={cn(
        "cn-media-player-seek-indicator group/seek-indicator",
        className,
      )}
      {...indicatorProps}
    >
      <IconPlaceholder
        lucide="ChevronsLeftIcon"
        tabler="IconChevronsLeft"
        hugeicons="ArrowLeftDoubleIcon"
        phosphor="CaretDoubleLeftIcon"
        remixicon="RiArrowLeftDoubleLine"
        className="cn-media-player-seek-indicator-backward-icon"
      />
      <SeekIndicator.Value
        // Video.js labels a percentage seek with the time from before it, so the live time stands in.
        render={(valueProps, state) => (
          <div {...valueProps}>
            {state.value ?? <Time.Value type="current" />}
          </div>
        )}
        className={cn("cn-media-player-seek-indicator-value")}
      />
      <IconPlaceholder
        lucide="ChevronsRightIcon"
        tabler="IconChevronsRight"
        hugeicons="ArrowRightDoubleIcon"
        phosphor="CaretDoubleRightIcon"
        remixicon="RiArrowRightDoubleLine"
        className="cn-media-player-seek-indicator-forward-icon"
      />
    </SeekIndicator.Root>
  );
}

const STATUS_INDICATOR_ACTIONS = ["togglePaused", "frameStep", "seekChapter"];

function MediaPlayerStatusIndicator(props: React.ComponentProps<"div">) {
  const { className, ...indicatorProps } = props;

  const store = useMediaPlayer();
  const media = useMedia();
  const t = useTranslator();

  const deriveCustomStatus: DeriveCustomStatus = (event, snapshot) => {
    if (!event.value) return null;
    const isForward = event.value > 0;

    if (event.action === "frameStep") {
      if (!snapshot.paused) return null;
      return {
        status: isForward ? "frame-forward" : "frame-backward",
        label: isForward
          ? t("indicators.nextFrame", { default: "Next frame" })
          : t("indicators.previousFrame", { default: "Previous frame" }),
        value: null,
      };
    }

    if (event.action === "seekChapter") {
      const cue = findChapterCue(
        store.state.chaptersCues,
        getMediaTime(media, snapshot.currentTime ?? 0),
        event.value,
      );
      if (!cue) return null;
      return {
        status: isForward ? "chapter-forward" : "chapter-backward",
        label:
          cue.text ||
          (isForward
            ? t("indicators.nextChapter", { default: "Next chapter" })
            : t("indicators.previousChapter", {
                default: "Previous chapter",
              })),
        value: null,
      };
    }

    return null;
  };

  return (
    <StatusIndicator.Root
      aria-hidden="true"
      actions={STATUS_INDICATOR_ACTIONS}
      deriveCustomStatus={deriveCustomStatus}
      data-slot="media-player-status-indicator"
      className={cn(
        "cn-media-player-status-indicator group/status-indicator",
        className,
      )}
      {...indicatorProps}
    >
      <IconPlaceholder
        lucide="PlayIcon"
        tabler="IconPlayerPlay"
        hugeicons="PlayIcon"
        phosphor="PlayIcon"
        remixicon="RiPlayLine"
        className="cn-media-player-status-indicator-play-icon"
      />
      <IconPlaceholder
        lucide="PauseIcon"
        tabler="IconPlayerPause"
        hugeicons="PauseIcon"
        phosphor="PauseIcon"
        remixicon="RiPauseLine"
        className="cn-media-player-status-indicator-pause-icon"
      />
      <IconPlaceholder
        lucide="ChevronLeftIcon"
        tabler="IconChevronLeft"
        hugeicons="ArrowLeft01Icon"
        phosphor="CaretLeftIcon"
        remixicon="RiArrowLeftSLine"
        className="cn-media-player-status-indicator-frame-backward-icon"
      />
      <IconPlaceholder
        lucide="ChevronRightIcon"
        tabler="IconChevronRight"
        hugeicons="ArrowRight01Icon"
        phosphor="CaretRightIcon"
        remixicon="RiArrowRightSLine"
        className="cn-media-player-status-indicator-frame-forward-icon"
      />
      <IconPlaceholder
        lucide="SkipBackIcon"
        tabler="IconPlayerSkipBack"
        hugeicons="PreviousIcon"
        phosphor="SkipBackIcon"
        remixicon="RiSkipBackLine"
        className="cn-media-player-status-indicator-chapter-backward-icon"
      />
      <IconPlaceholder
        lucide="SkipForwardIcon"
        tabler="IconPlayerSkipForward"
        hugeicons="NextIcon"
        phosphor="SkipForwardIcon"
        remixicon="RiSkipForwardLine"
        className="cn-media-player-status-indicator-chapter-forward-icon"
      />
      <StatusIndicator.Value
        className={cn("cn-media-player-status-indicator-value")}
      />
    </StatusIndicator.Root>
  );
}

function getButtonRender(asChild: boolean | undefined) {
  return asChild ? (
    <SlotPrimitive.Slot />
  ) : (
    <Button type="button" variant="ghost" size="icon" />
  );
}

function MediaPlayerPlay(props: ButtonProps) {
  const { asChild, className, children, ...playProps } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerPlay");

  return (
    <MediaPlayerTooltip>
      <PlayButton
        data-slot="media-player-play"
        disabled={disabled}
        render={getButtonRender(asChild)}
        className={cn("cn-media-player-play group/play", className)}
        {...playProps}
      >
        {children ?? (
          <>
            <IconPlaceholder
              lucide="PlayIcon"
              tabler="IconPlayerPlay"
              hugeicons="PlayIcon"
              phosphor="PlayIcon"
              remixicon="RiPlayLine"
              className="cn-media-player-play-icon"
            />
            <IconPlaceholder
              lucide="PauseIcon"
              tabler="IconPlayerPause"
              hugeicons="PauseIcon"
              phosphor="PauseIcon"
              remixicon="RiPauseLine"
              className="cn-media-player-pause-icon"
            />
          </>
        )}
      </PlayButton>
    </MediaPlayerTooltip>
  );
}

interface MediaPlayerSeekButtonProps extends ButtonProps {
  seconds?: number;
}

const SEEK_SHORTCUTS: Record<number, string> = {
  [-SEEK_STEP_SHORT]: "←",
  [SEEK_STEP_SHORT]: "→",
  [-SEEK_STEP_LONG]: "J",
  [SEEK_STEP_LONG]: "L",
};

function MediaPlayerSeekBackward(props: MediaPlayerSeekButtonProps) {
  const {
    seconds = SEEK_STEP_SHORT,
    asChild,
    className,
    children,
    ...seekProps
  } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerSeekBackward");

  return (
    <MediaPlayerTooltip shortcut={SEEK_SHORTCUTS[-seconds]}>
      <SeekButton
        data-slot="media-player-seek-backward"
        seconds={-seconds}
        disabled={disabled}
        render={getButtonRender(asChild)}
        className={cn("cn-media-player-seek-backward", className)}
        {...seekProps}
      >
        {children ?? (
          <IconPlaceholder
            lucide="RewindIcon"
            tabler="IconRewindBackward10"
            hugeicons="ReplayIcon"
            phosphor="RewindIcon"
            remixicon="RiReplay10Line"
          />
        )}
      </SeekButton>
    </MediaPlayerTooltip>
  );
}

function MediaPlayerSeekForward(props: MediaPlayerSeekButtonProps) {
  const {
    seconds = SEEK_STEP_LONG,
    asChild,
    className,
    children,
    ...seekProps
  } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerSeekForward");

  return (
    <MediaPlayerTooltip shortcut={SEEK_SHORTCUTS[seconds]}>
      <SeekButton
        data-slot="media-player-seek-forward"
        seconds={seconds}
        disabled={disabled}
        render={getButtonRender(asChild)}
        className={cn("cn-media-player-seek-forward", className)}
        {...seekProps}
      >
        {children ?? (
          <IconPlaceholder
            lucide="FastForwardIcon"
            tabler="IconPlayerSkipForward"
            hugeicons="FastForwardIcon"
            phosphor="FastForwardIcon"
            remixicon="RiSpeedLine"
          />
        )}
      </SeekButton>
    </MediaPlayerTooltip>
  );
}

interface MediaPlayerSeekProps extends Omit<
  React.ComponentProps<typeof TimeSlider.Root>,
  "children"
> {
  showTime?: boolean;
  showChapter?: boolean;
  showTooltip?: boolean;
}

function MediaPlayerSeek(props: MediaPlayerSeekProps) {
  const {
    showTime = false,
    showChapter = true,
    showTooltip = true,
    changeThrottle = 250,
    className,
    ...seekProps
  } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerSeek");

  const seek = (
    <TimeSlider.Root
      data-slot="media-player-seek"
      disabled={disabled}
      changeThrottle={changeThrottle}
      className={cn("cn-media-player-seek group/seek", className)}
      {...seekProps}
    >
      <TimeSlider.Track className={cn("cn-media-player-seek-track")}>
        <TimeSlider.Buffer className={cn("cn-media-player-seek-buffer")} />
        <TimeSlider.Fill className={cn("cn-media-player-seek-fill")} />
        {showChapter && (
          <TimeSlider.Chapters
            className={cn("cn-media-player-seek-chapters")}
            renderChapter={(chapterProps) => (
              <div
                {...chapterProps}
                className={cn("cn-media-player-seek-chapter")}
              />
            )}
          />
        )}
      </TimeSlider.Track>
      <TimeSlider.Thumb className={cn("cn-media-player-seek-thumb")} />
      {showTooltip && (
        <TimeSlider.Preview className={cn("cn-media-player-seek-preview")}>
          <Slider.Thumbnail.Root
            className={cn("cn-media-player-seek-thumbnail")}
          >
            <Slider.Thumbnail.Image
              className={cn("cn-media-player-seek-thumbnail-image")}
            />
          </Slider.Thumbnail.Root>
          {showChapter && (
            <TimeSlider.ChapterTitle
              className={cn("cn-media-player-seek-chapter-title")}
            />
          )}
          <TimeSlider.Value
            type="pointer"
            className={cn("cn-media-player-seek-time")}
          />
        </TimeSlider.Preview>
      )}
    </TimeSlider.Root>
  );

  if (!showTime) return seek;

  return (
    <div
      data-slot="media-player-seek-container"
      className={cn("cn-media-player-seek-container")}
    >
      <Time.Value type="current" className={cn("cn-media-player-time")} />
      {seek}
      <Time.Value type="duration" className={cn("cn-media-player-time")} />
    </div>
  );
}

interface MediaPlayerVolumeProps extends Omit<
  React.ComponentProps<typeof VolumeSlider.Root>,
  "children"
> {
  expandable?: boolean;
}

function MediaPlayerVolume(props: MediaPlayerVolumeProps) {
  const { expandable = false, className, ...volumeProps } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerVolume");

  return (
    <div
      data-slot="media-player-volume-container"
      data-expandable={expandable ? "" : undefined}
      className={cn("cn-media-player-volume-container group/volume")}
    >
      <MediaPlayerTooltip>
        <MuteButton
          data-slot="media-player-mute"
          disabled={disabled}
          render={getButtonRender(false)}
          className={cn("cn-media-player-mute group/mute")}
        >
          <IconPlaceholder
            lucide="VolumeXIcon"
            tabler="IconVolumeOff"
            hugeicons="VolumeOffIcon"
            phosphor="SpeakerSlashIcon"
            remixicon="RiVolumeMuteLine"
            className="cn-media-player-volume-off-icon"
          />
          <IconPlaceholder
            lucide="Volume1Icon"
            tabler="IconVolume2"
            hugeicons="VolumeLowIcon"
            phosphor="SpeakerLowIcon"
            remixicon="RiVolumeDownLine"
            className="cn-media-player-volume-low-icon"
          />
          <IconPlaceholder
            lucide="Volume2Icon"
            tabler="IconVolume"
            hugeicons="VolumeHighIcon"
            phosphor="SpeakerHighIcon"
            remixicon="RiVolumeUpLine"
            className="cn-media-player-volume-high-icon"
          />
        </MuteButton>
      </MediaPlayerTooltip>
      <VolumeSlider.Root
        data-slot="media-player-volume"
        disabled={disabled}
        className={cn("cn-media-player-volume", className)}
        {...volumeProps}
      >
        <VolumeSlider.Track className={cn("cn-media-player-volume-track")}>
          <VolumeSlider.Fill className={cn("cn-media-player-volume-fill")} />
        </VolumeSlider.Track>
        <VolumeSlider.Thumb className={cn("cn-media-player-volume-thumb")} />
      </VolumeSlider.Root>
    </div>
  );
}

interface MediaPlayerTimeProps extends Omit<
  React.ComponentProps<"span">,
  "ref"
> {
  variant?: "progress" | "remaining" | "duration";
}

function MediaPlayerTime(props: MediaPlayerTimeProps) {
  const { variant = "progress", className, ...timeProps } = props;

  if (variant !== "progress") {
    return (
      <Time.Value
        data-slot="media-player-time"
        type={variant}
        className={cn("cn-media-player-time", className)}
        {...timeProps}
      />
    );
  }

  return (
    <Time.Group
      data-slot="media-player-time"
      className={cn("cn-media-player-time", className)}
      {...timeProps}
    >
      <Time.Value type="current" />
      <Time.Separator />
      <Time.Value type="duration" />
    </Time.Group>
  );
}

function useMenuProps(onOpenChangeProp?: (open: boolean) => void) {
  const store = useMediaPlayer();
  const container = useContainer();
  const isFullscreen = useMediaPlayer((state) => state.isFullscreen);
  const releaseRef = React.useRef<(() => void) | null>(null);

  function onOpenChange(open: boolean) {
    releaseRef.current?.();
    releaseRef.current = open ? store.requestControlsLock() : null;
    onOpenChangeProp?.(open);
  }

  return {
    onOpenChange,
    container: isFullscreen ? container : undefined,
    onPointerUp: stopContainerFocus,
  };
}

// Video.js's Container takes focus on pointer up, which closes a portaled menu.
function stopContainerFocus(event: React.PointerEvent) {
  event.stopPropagation();
}

interface MediaPlayerMenuProps
  extends
    Omit<React.ComponentProps<typeof DropdownMenu>, "dir">,
    Pick<
      React.ComponentProps<typeof DropdownMenuPrimitive.Content>,
      "sideOffset"
    >,
    Omit<ButtonProps, "asChild" | "dir"> {}

// In fullscreen the menu sits inside the player, whose hotkey listener would take its arrow keys first.
function MediaPlayerMenuHotkeyLock() {
  const { lockHotkeys } = useMediaPlayerContext("MediaPlayerMenuContent");
  const isFullscreen = useMediaPlayer((state) => state.isFullscreen);

  React.useEffect(() => {
    if (!isFullscreen) return;
    return lockHotkeys();
  }, [isFullscreen, lockHotkeys]);

  return null;
}

function MediaPlayerMenuContent({
  container,
  align = "start",
  sideOffset = 4,
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content> & {
  container?: DropdownMenuPrimitive.DropdownMenuPortalProps["container"];
}) {
  return (
    <DropdownMenuPrimitive.Portal container={container}>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        align={align}
        sideOffset={sideOffset}
        collisionPadding={MENU_COLLISION_PADDING}
        className={cn(
          "cn-dropdown-menu-content cn-menu-target cn-menu-translucent z-50 max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto data-[state=closed]:overflow-hidden",
          className,
        )}
        {...props}
      >
        {children}
        <MediaPlayerMenuHotkeyLock />
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Portal>
  );
}

function MediaPlayerPlaybackSpeed(props: MediaPlayerMenuProps) {
  const {
    open,
    defaultOpen,
    onOpenChange: onOpenChangeProp,
    modal = false,
    sideOffset = FLOATING_MENU_SIDE_OFFSET,
    className,
    disabled,
    ...triggerProps
  } = props;

  const context = useMediaPlayerContext("MediaPlayerPlaybackSpeed");
  const menu = useMenuProps(onOpenChangeProp);
  const playbackRate = usePlaybackRateOptions();

  if (!playbackRate || playbackRate.hidden) return null;

  return (
    <DropdownMenu
      modal={modal}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={menu.onOpenChange}
      dir={context.dir}
    >
      <MediaPlayerTooltip tooltip={playbackRate.label} shortcut={["<", ">"]}>
        <DropdownMenuTrigger asChild onPointerUp={menu.onPointerUp}>
          <Button
            type="button"
            aria-label={`${playbackRate.label}, ${playbackRate.selectedLabel}`}
            data-slot="media-player-playback-speed"
            disabled={disabled || context.disabled || playbackRate.disabled}
            {...triggerProps}
            variant="ghost"
            size="icon"
            className={cn("cn-media-player-playback-speed", className)}
          >
            {playbackRate.rate}x
          </Button>
        </DropdownMenuTrigger>
      </MediaPlayerTooltip>
      <MediaPlayerMenuContent
        container={menu.container}
        onPointerUp={menu.onPointerUp}
        sideOffset={sideOffset}
        align="center"
        className={cn("cn-media-player-menu dark")}
      >
        <DropdownMenuRadioGroup
          value={playbackRate.value}
          onValueChange={playbackRate.setValue}
        >
          {playbackRate.options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              aria-label={option.ariaLabel}
              disabled={option.disabled}
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </MediaPlayerMenuContent>
    </DropdownMenu>
  );
}

function MediaPlayerSettingsSubContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sideOffset, setSideOffset] = React.useState<number>();

  // Radix only flips a submenu to the other side, so when neither side fits, it overlaps the parent menu instead.
  const onContentMount = React.useCallback((content: HTMLDivElement | null) => {
    const trigger = document.getElementById(
      content?.getAttribute("aria-labelledby") ?? "",
    );
    if (!content || !trigger) return;

    const rect = trigger.getBoundingClientRect();
    const width = content.offsetWidth;
    const spaceRight =
      document.documentElement.clientWidth -
      MENU_COLLISION_PADDING -
      rect.right;
    const spaceLeft = rect.left - MENU_COLLISION_PADDING;

    if (width <= spaceRight || width <= spaceLeft) {
      setSideOffset(undefined);
      return;
    }

    const isRtl = getComputedStyle(trigger).direction === "rtl";
    setSideOffset((isRtl ? spaceLeft : spaceRight) - width);
  }, []);

  return (
    <DropdownMenuSubContent
      ref={onContentMount}
      sideOffset={sideOffset}
      collisionPadding={MENU_COLLISION_PADDING}
      className={cn("dark")}
    >
      {children}
    </DropdownMenuSubContent>
  );
}

function MediaPlayerSettings(props: MediaPlayerMenuProps) {
  const {
    open,
    defaultOpen,
    onOpenChange: onOpenChangeProp,
    modal = false,
    sideOffset = FLOATING_MENU_SIDE_OFFSET,
    className,
    disabled,
    children,
    ...triggerProps
  } = props;

  const context = useMediaPlayerContext("MediaPlayerSettings");
  const menu = useMenuProps(onOpenChangeProp);
  const playbackRate = usePlaybackRateOptions();
  const quality = useQualityOptions();
  const audioTrack = useAudioTrackOptions();
  // Tracks that share a label, like two encodings of one language, offer no choice.
  const hasAudioChoice =
    new Set(audioTrack?.options.map((option) => option.label)).size > 1;
  const captions = useCaptionsOptions();
  const settingsLabel = useTranslator()("menu.settings", {
    default: "Settings",
  });

  return (
    <DropdownMenu
      modal={modal}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={menu.onOpenChange}
      dir={context.dir}
    >
      <MediaPlayerTooltip tooltip={settingsLabel}>
        <DropdownMenuTrigger asChild onPointerUp={menu.onPointerUp}>
          <Button
            type="button"
            aria-label={settingsLabel}
            data-slot="media-player-settings"
            disabled={disabled || context.disabled}
            {...triggerProps}
            variant="ghost"
            size="icon"
            className={cn("cn-media-player-settings", className)}
          >
            {children ?? (
              <IconPlaceholder
                lucide="SettingsIcon"
                tabler="IconSettings"
                hugeicons="Settings01Icon"
                phosphor="GearIcon"
                remixicon="RiSettings3Line"
              />
            )}
          </Button>
        </DropdownMenuTrigger>
      </MediaPlayerTooltip>
      <MediaPlayerMenuContent
        container={menu.container}
        onPointerUp={menu.onPointerUp}
        sideOffset={sideOffset}
        align="end"
        className={cn("cn-media-player-settings-menu dark")}
      >
        {[
          playbackRate,
          quality,
          hasAudioChoice ? audioTrack : null,
          captions,
        ].map((group) =>
          group && !group.hidden ? (
            <DropdownMenuSub key={group.label}>
              <DropdownMenuSubTrigger
                aria-label={`${group.label}, ${group.selectedLabel}`}
                disabled={group.disabled}
              >
                <span className={cn("cn-media-player-settings-sub-label")}>
                  {group.label}
                </span>
                <span className={cn("cn-media-player-settings-sub-value")}>
                  {group.selectedLabel}
                </span>
              </DropdownMenuSubTrigger>
              <MediaPlayerSettingsSubContent>
                <DropdownMenuRadioGroup
                  value={group.value}
                  onValueChange={group.setValue}
                >
                  {group.options.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.value}
                      value={option.value}
                      aria-label={option.ariaLabel}
                      disabled={option.disabled}
                    >
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </MediaPlayerSettingsSubContent>
            </DropdownMenuSub>
          ) : null,
        )}
      </MediaPlayerMenuContent>
    </DropdownMenu>
  );
}

function toggleLoop(media: { loop: boolean }) {
  media.loop = !media.loop;
  return media.loop;
}

function MediaPlayerLoop(props: ButtonProps) {
  const { asChild, className, children, onClick, ...loopProps } = props;

  const context = useMediaPlayerContext("MediaPlayerLoop");
  const media = useMedia();
  const loopLabel = useTranslator()("buttons.loop", { default: "Loop" });
  const [isLooping, setIsLooping] = React.useState(false);

  function onLoopToggle() {
    if (!media || !isMediaSeekCapable(media)) return;
    setIsLooping(toggleLoop(media));
  }

  useHotkey({
    keys: "r",
    action: "toggleLoop",
    disabled: context.disabled || context.isHotkeyLocked || !media,
    onActivate: onLoopToggle,
  });

  const ButtonPrimitive = asChild ? SlotPrimitive.Slot : Button;

  return (
    <MediaPlayerTooltip tooltip={loopLabel} shortcut="R">
      <ButtonPrimitive
        type="button"
        aria-label={loopLabel}
        aria-pressed={isLooping}
        aria-keyshortcuts="r"
        data-slot="media-player-loop"
        disabled={context.disabled || !media}
        variant="ghost"
        size="icon"
        {...loopProps}
        className={cn("cn-media-player-loop", className)}
        onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (!event.defaultPrevented) onLoopToggle();
        }}
      >
        {children ?? (
          <IconPlaceholder
            lucide="RepeatIcon"
            tabler="IconRepeat"
            hugeicons="RepeatIcon"
            phosphor="RepeatIcon"
            remixicon="RiRepeatLine"
          />
        )}
      </ButtonPrimitive>
    </MediaPlayerTooltip>
  );
}

function MediaPlayerFullscreen(props: ButtonProps) {
  const { asChild, className, children, ...fullscreenProps } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerFullscreen");

  return (
    <MediaPlayerTooltip>
      <FullscreenButton
        data-slot="media-player-fullscreen"
        disabled={disabled}
        render={getButtonRender(asChild)}
        className={cn("cn-media-player-fullscreen group/fullscreen", className)}
        {...fullscreenProps}
      >
        {children ?? (
          <>
            <IconPlaceholder
              lucide="Maximize2Icon"
              tabler="IconMaximize"
              hugeicons="MaximizeIcon"
              phosphor="ArrowsOutIcon"
              remixicon="RiFullscreenLine"
              className="cn-media-player-fullscreen-enter-icon"
            />
            <IconPlaceholder
              lucide="Minimize2Icon"
              tabler="IconMinimize"
              hugeicons="MinimizeIcon"
              phosphor="ArrowsInIcon"
              remixicon="RiFullscreenExitLine"
              className="cn-media-player-fullscreen-exit-icon"
            />
          </>
        )}
      </FullscreenButton>
    </MediaPlayerTooltip>
  );
}

function MediaPlayerPiP(props: ButtonProps) {
  const { asChild, className, children, ...pipProps } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerPiP");

  return (
    <MediaPlayerTooltip>
      <PiPButton
        data-slot="media-player-pip"
        disabled={disabled}
        render={getButtonRender(asChild)}
        className={cn("cn-media-player-pip group/pip", className)}
        {...pipProps}
      >
        {children ?? (
          <>
            <IconPlaceholder
              lucide="PictureInPicture2Icon"
              tabler="IconPictureInPictureOn"
              hugeicons="PictureInPictureOnIcon"
              phosphor="PictureInPictureIcon"
              remixicon="RiPictureInPicture2Line"
              className="cn-media-player-pip-enter-icon"
            />
            <IconPlaceholder
              lucide="PictureInPictureIcon"
              tabler="IconPictureInPicture"
              hugeicons="PictureInPictureOnIcon"
              phosphor="PictureInPictureIcon"
              remixicon="RiPictureInPictureLine"
              className="cn-media-player-pip-exit-icon"
            />
          </>
        )}
      </PiPButton>
    </MediaPlayerTooltip>
  );
}

function MediaPlayerAirPlay(props: ButtonProps) {
  const { asChild, className, children, ...airPlayProps } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerAirPlay");

  return (
    <MediaPlayerTooltip>
      <AirPlayButton
        data-slot="media-player-airplay"
        disabled={disabled}
        render={getButtonRender(asChild)}
        className={cn("cn-media-player-airplay", className)}
        {...airPlayProps}
      >
        {children ?? (
          <IconPlaceholder
            lucide="AirplayIcon"
            tabler="IconScreenShare"
            hugeicons="AirplayLineIcon"
            phosphor="AirplayIcon"
            remixicon="RiAirplayLine"
          />
        )}
      </AirPlayButton>
    </MediaPlayerTooltip>
  );
}

function MediaPlayerCast(props: ButtonProps) {
  const { asChild, className, children, ...castProps } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerCast");
  const isCastShown = useMediaPlayer(
    (state) =>
      state.remotePlaybackAvailability === "available" ||
      state.remotePlaybackState !== "disconnected",
  );

  if (!isCastShown) return null;

  return (
    <MediaPlayerTooltip>
      <CastButton
        data-slot="media-player-cast"
        disabled={disabled}
        render={getButtonRender(asChild)}
        className={cn("cn-media-player-cast", className)}
        {...castProps}
      >
        {children ?? (
          <IconPlaceholder
            lucide="CastIcon"
            tabler="IconCast"
            hugeicons="CastIcon"
            phosphor="ScreencastIcon"
            remixicon="RiCastLine"
          />
        )}
      </CastButton>
    </MediaPlayerTooltip>
  );
}

function MediaPlayerCaptions(props: ButtonProps) {
  const { asChild, className, children, ...captionsProps } = props;

  const { disabled } = useMediaPlayerContext("MediaPlayerCaptions");

  return (
    <MediaPlayerTooltip>
      <CaptionsButton
        data-slot="media-player-captions"
        disabled={disabled}
        render={getButtonRender(asChild)}
        className={cn("cn-media-player-captions group/captions", className)}
        {...captionsProps}
      >
        {children ?? (
          <>
            <IconPlaceholder
              lucide="SubtitlesIcon"
              tabler="IconCaptions"
              hugeicons="ClosedCaptionIcon"
              phosphor="ClosedCaptioningIcon"
              remixicon="RiClosedCaptioningLine"
              className="cn-media-player-captions-on-icon"
            />
            <IconPlaceholder
              lucide="CaptionsOffIcon"
              tabler="IconCaptionsOff"
              hugeicons="ClosedCaptionIcon"
              phosphor="ClosedCaptioningIcon"
              remixicon="RiClosedCaptioningOffLine"
              className="cn-media-player-captions-off-icon"
            />
          </>
        )}
      </CaptionsButton>
    </MediaPlayerTooltip>
  );
}

function MediaPlayerDownload(props: ButtonProps) {
  const { asChild, className, children, onClick, ...downloadProps } = props;

  const context = useMediaPlayerContext("MediaPlayerDownload");
  const currentSrc = useMediaPlayer((state) => state.currentSrc);
  const isDisabled = context.disabled || !currentSrc;
  const downloadLabel = useTranslator()("buttons.download", {
    default: "Download",
  });

  function onDownload() {
    const link = document.createElement("a");
    link.href = currentSrc;
    link.download = "";
    link.click();
  }

  useHotkey({
    keys: "d",
    action: "download",
    disabled: isDisabled || context.isHotkeyLocked,
    onActivate: onDownload,
  });

  const ButtonPrimitive = asChild ? SlotPrimitive.Slot : Button;

  return (
    <MediaPlayerTooltip tooltip={downloadLabel} shortcut="D">
      <ButtonPrimitive
        type="button"
        aria-label={downloadLabel}
        aria-keyshortcuts="d"
        data-slot="media-player-download"
        disabled={isDisabled}
        variant="ghost"
        size="icon"
        {...downloadProps}
        className={cn("cn-media-player-download", className)}
        onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (!event.defaultPrevented) onDownload();
        }}
      >
        {children ?? (
          <IconPlaceholder
            lucide="DownloadIcon"
            tabler="IconDownload"
            hugeicons="Download01Icon"
            phosphor="DownloadSimpleIcon"
            remixicon="RiDownloadLine"
          />
        )}
      </ButtonPrimitive>
    </MediaPlayerTooltip>
  );
}

interface ShortcutItem {
  action: string;
  value?: number;
  keys: string[];
  labelKey: string;
  label: string;
}

const SHORTCUT_ITEMS: ShortcutItem[] = [
  {
    action: "togglePaused",
    keys: ["Space", "K"],
    labelKey: "shortcuts.playPause",
    label: "Play or pause",
  },
  {
    action: "seekStep",
    value: SEEK_STEP_SHORT,
    keys: ["←", "→"],
    labelKey: "shortcuts.seekShort",
    label: `Seek ${SEEK_STEP_SHORT} seconds`,
  },
  {
    action: "seekStep",
    value: SEEK_STEP_LONG,
    keys: ["J", "L"],
    labelKey: "shortcuts.seekLong",
    label: `Seek ${SEEK_STEP_LONG} seconds`,
  },
  {
    action: "frameStep",
    keys: [",", "."],
    labelKey: "shortcuts.frameStep",
    label: "Step one frame while paused",
  },
  {
    action: "seekChapter",
    keys: ["←", "→"],
    labelKey: "shortcuts.chapter",
    label: "Previous or next chapter",
  },
  {
    action: "seekToPercent",
    keys: ["0–9"],
    labelKey: "shortcuts.seekPercent",
    label: "Seek to 0% to 90%",
  },
  {
    action: "seekToPercent",
    value: 0,
    keys: ["Home", "End"],
    labelKey: "shortcuts.seekEnds",
    label: "Seek to the start or end",
  },
  {
    action: "volumeStep",
    keys: ["↑", "↓"],
    labelKey: "shortcuts.volume",
    label: "Volume up or down",
  },
  {
    action: "toggleMuted",
    keys: ["M"],
    labelKey: "shortcuts.mute",
    label: "Mute",
  },
  {
    action: "speedUp",
    keys: ["<", ">"],
    labelKey: "shortcuts.speed",
    label: "Slower or faster",
  },
  {
    action: "toggleSubtitles",
    keys: ["C"],
    labelKey: "shortcuts.captions",
    label: "Captions",
  },
  {
    action: "toggleFullscreen",
    keys: ["F"],
    labelKey: "shortcuts.fullscreen",
    label: "Fullscreen",
  },
  {
    action: "togglePictureInPicture",
    keys: ["P"],
    labelKey: "shortcuts.pip",
    label: "Picture in picture",
  },
  {
    action: "toggleLoop",
    keys: ["R"],
    labelKey: "shortcuts.loop",
    label: "Loop",
  },
  {
    action: "download",
    keys: ["D"],
    labelKey: "shortcuts.download",
    label: "Download",
  },
  {
    action: "toggleShortcuts",
    keys: ["?"],
    labelKey: "shortcuts.help",
    label: "Keyboard shortcuts",
  },
];

interface MediaPlayerShortcutsProps extends React.ComponentProps<"div"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function MediaPlayerShortcuts(props: MediaPlayerShortcutsProps) {
  const {
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    onKeyDown,
    className,
    ...shortcutsProps
  } = props;

  const context = useMediaPlayerContext("MediaPlayerShortcuts");
  const t = useTranslator();
  const isMac = useIsMac();
  const title = t("shortcuts.title", { default: "Keyboard shortcuts" });
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  function setOpen(nextOpen: boolean) {
    if (nextOpen === open) return;
    onOpenChange?.(nextOpen);
    if (openProp === undefined) setUncontrolledOpen(nextOpen);
  }

  useHotkey({
    keys: "?",
    action: "toggleShortcuts",
    disabled: context.disabled || context.isHotkeyLocked,
    onActivate: () => setOpen(!open),
  });

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Popup
        data-slot="media-player-shortcuts"
        className={cn(
          "cn-media-player-shortcuts @container/media-player-shortcuts",
          className,
        )}
        {...shortcutsProps}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Tab") {
            event.preventDefault();
            focusNext(event.currentTarget, event.shiftKey ? -1 : 1);
          } else if (event.key === "?") {
            // Player hotkeys are locked while the dialog is open.
            event.preventDefault();
            setOpen(false);
          }
        }}
      >
        <div className={cn("cn-media-player-shortcuts-header")}>
          <Dialog.Title className={cn("cn-media-player-shortcuts-title")}>
            {title}
          </Dialog.Title>
          <Dialog.Close
            aria-label={t("shortcuts.close", { default: "Close" })}
            render={<Button type="button" variant="ghost" size="icon-sm" />}
          >
            <IconPlaceholder
              lucide="XIcon"
              tabler="IconX"
              hugeicons="Cancel01Icon"
              phosphor="XIcon"
              remixicon="RiCloseLine"
            />
          </Dialog.Close>
        </div>
        <dl
          tabIndex={0}
          aria-label={title}
          className={cn("cn-media-player-shortcuts-list")}
        >
          {SHORTCUT_ITEMS.map((item) => (
            <MediaPlayerShortcutsItem
              key={`${item.action}${item.value ?? ""}`}
              action={item.action}
              value={item.value}
              label={t(item.labelKey, { default: item.label })}
              keys={
                item.action === "seekChapter"
                  ? item.keys.map((key) => `${isMac ? "⌥" : "Ctrl"} ${key}`)
                  : item.keys
              }
            />
          ))}
        </dl>
      </Dialog.Popup>
    </Dialog.Root>
  );
}

interface MediaPlayerShortcutsItemProps {
  action: string;
  value?: number;
  label: string;
  keys: string[];
}

function focusNext(container: HTMLElement, direction: number) {
  const items = Array.from(
    container.querySelectorAll<HTMLElement>("button, [tabindex='0']"),
  );
  const index = items.indexOf(document.activeElement as HTMLElement);
  items.at((index + direction) % items.length)?.focus();
}

function MediaPlayerShortcutsItem(props: MediaPlayerShortcutsItemProps) {
  const { action, value, label, keys } = props;

  const shortcut = useHotkeyShortcut(action, value);

  if (!shortcut.aria) return null;

  return (
    <div className={cn("cn-media-player-shortcuts-item")}>
      <dt>{label}</dt>
      <dd className={cn("cn-media-player-shortcuts-keys")}>
        {keys.map((key) => (
          <kbd key={key} className={cn("cn-media-player-shortcuts-key")}>
            {key}
          </kbd>
        ))}
      </dd>
    </div>
  );
}

interface MediaPlayerTooltipProps extends Omit<
  React.ComponentProps<typeof Tooltip.Root>,
  "children"
> {
  tooltip?: React.ReactNode;
  shortcut?: string | string[];
  children: React.ReactElement;
}

function MediaPlayerTooltip(props: MediaPlayerTooltipProps) {
  const { tooltip, shortcut, side = "top", children, ...tooltipProps } = props;

  const context = useMediaPlayerContext("MediaPlayerTooltip");

  if (!context.showTooltip) return children;

  return (
    <Tooltip.Root side={side} {...tooltipProps}>
      <Tooltip.Trigger render={children} />
      <Tooltip.Popup
        data-slot="media-player-tooltip"
        style={
          {
            "--media-tooltip-side-offset": `${context.tooltipSideOffset}px`,
          } as React.CSSProperties
        }
        className={cn("cn-media-player-tooltip")}
      >
        <Tooltip.Label>{tooltip}</Tooltip.Label>
        <Tooltip.Shortcut className={cn("cn-media-player-tooltip-shortcut")}>
          {Array.isArray(shortcut) ? shortcut.join(" ") : shortcut}
        </Tooltip.Shortcut>
      </Tooltip.Popup>
    </Tooltip.Root>
  );
}

export {
  MediaPlayer,
  MediaPlayerAirPlay,
  MediaPlayerAudio,
  MediaPlayerCaptions,
  MediaPlayerCast,
  MediaPlayerControls,
  MediaPlayerControlsOverlay,
  MediaPlayerDownload,
  MediaPlayerError,
  MediaPlayerFullscreen,
  MediaPlayerLoading,
  MediaPlayerLoop,
  MediaPlayerPiP,
  MediaPlayerPlay,
  MediaPlayerPlaybackSpeed,
  type MediaPlayerProps,
  MediaPlayerSeek,
  MediaPlayerSeekBackward,
  MediaPlayerSeekForward,
  MediaPlayerSeekIndicator,
  MediaPlayerSettings,
  MediaPlayerShortcuts,
  MediaPlayerStatusIndicator,
  MediaPlayerTime,
  MediaPlayerTooltip,
  MediaPlayerVideo,
  MediaPlayerVolume,
  MediaPlayerVolumeIndicator,
  useMediaPlayer,
};
