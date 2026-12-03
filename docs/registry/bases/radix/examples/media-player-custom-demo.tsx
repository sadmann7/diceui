"use client";

import { PlayIcon } from "lucide-react";

import { Button } from "@/registry/bases/radix/ui/button";
import {
  MediaPlayer,
  MediaPlayerControls,
  MediaPlayerFullscreen,
  MediaPlayerPlay,
  MediaPlayerSeek,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
  useMediaPlayer,
} from "@/registry/bases/radix/ui/media-player";

const VIDEO_SRC =
  "https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4";

export default function MediaPlayerCustomDemo() {
  return (
    <figure className="flex w-full flex-col gap-2">
      <MediaPlayer className="rounded-2xl bg-black" autoHide>
        <MediaPlayerVideo src={VIDEO_SRC} preload="metadata" />
        <PlayOverlay />
        <MediaPlayerControls className="inset-x-3 bottom-3 gap-2 rounded-full bg-black/60 px-2 py-1 text-white backdrop-blur-md dark:text-white">
          <MediaPlayerPlay className="rounded-full text-white hover:bg-white/15 hover:text-white" />
          <MediaPlayerSeek showTooltip={false} className="flex-1" />
          <MediaPlayerTime
            variant="remaining"
            className="min-w-12 justify-end text-xs text-white/80"
          />
          <MediaPlayerVolume className="text-white [&_button]:rounded-full [&_button]:text-white [&_button]:hover:bg-white/15 [&_button]:hover:text-white" />
          <MediaPlayerFullscreen className="rounded-full text-white hover:bg-white/15 hover:text-white" />
        </MediaPlayerControls>
      </MediaPlayer>
      <figcaption className="text-xs text-muted-foreground">
        Sintel trailer, © copyright Blender Foundation |{" "}
        <a
          href="https://durian.blender.org"
          className="underline underline-offset-4"
        >
          durian.blender.org
        </a>
        , licensed under{" "}
        <a
          href="https://creativecommons.org/licenses/by/3.0/"
          className="underline underline-offset-4"
        >
          CC BY 3.0
        </a>
        .
      </figcaption>
    </figure>
  );
}

function PlayOverlay() {
  const store = useMediaPlayer();
  const isPaused = useMediaPlayer((state) => state.paused);

  if (!isPaused) return null;

  return (
    <Button
      aria-label="Play"
      size="icon"
      className="absolute top-1/2 left-1/2 z-40 size-16 -translate-1/2 rounded-full bg-white/90 text-black shadow-lg backdrop-blur hover:bg-white"
      onClick={() => void store.play()}
    >
      <PlayIcon className="size-7 translate-x-0.5 fill-current" />
    </Button>
  );
}
