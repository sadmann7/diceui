"use client";

import { PlayIcon } from "lucide-react";

import { Button } from "@/registry/bases/ui-sdk/ui/button";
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
} from "@/registry/bases/ui-sdk/ui/media-player";

const PLAYBACK_ID = "Sc89iWAyNkhJ3P1rQ02nrEdCFTnfT01CZ2KmaEcxXfB008";
const VIDEO_SRC = `https://stream.mux.com/${PLAYBACK_ID}/medium.mp4`;
const POSTER_SRC = `https://image.mux.com/${PLAYBACK_ID}/thumbnail.webp?width=1280&time=390`;

export default function MediaPlayerCustomDemo() {
  return (
    <div className="w-full">
      <MediaPlayer className="rounded-2xl bg-black" autoHide>
        <MediaPlayerVideo
          className="aspect-video"
          src={VIDEO_SRC}
          poster={POSTER_SRC}
          preload="metadata"
        />
        <PlayOverlay />
        <MediaPlayerControls className="inset-x-3 bottom-3 gap-2 rounded-full bg-black/60 px-2 py-1 text-white backdrop-blur-md dark:text-white">
          <MediaPlayerPlay className="rounded-full text-white hover:bg-white/15 hover:text-white" />
          <MediaPlayerSeek showTooltip={false} className="min-w-10 flex-1" />
          <MediaPlayerTime
            variant="remaining"
            className="min-w-12 justify-end text-xs text-white/80 @max-[14rem]/media-player-controls:hidden"
          />
          <MediaPlayerVolume className="text-white @max-sm/media-player-controls:hidden [&_button]:rounded-full [&_button]:text-white [&_button]:hover:bg-white/15 [&_button]:hover:text-white" />
          <MediaPlayerFullscreen className="rounded-full text-white hover:bg-white/15 hover:text-white" />
        </MediaPlayerControls>
      </MediaPlayer>
    </div>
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
