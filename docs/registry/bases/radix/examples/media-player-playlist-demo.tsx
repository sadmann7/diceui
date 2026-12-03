"use client";

import { useHotkey } from "@videojs/react";
import { cn } from "cn";
import {
  ListMusicIcon,
  PauseCircleIcon,
  PlayCircleIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/bases/radix/ui/button";
import {
  MediaPlayer,
  MediaPlayerAudio,
  MediaPlayerControls,
  MediaPlayerLoading,
  MediaPlayerPlay,
  MediaPlayerSeek,
  MediaPlayerTime,
  MediaPlayerTooltip,
  MediaPlayerVolume,
  useMediaPlayer,
} from "@/registry/bases/radix/ui/media-player";
import { ScrollArea } from "@/registry/bases/radix/ui/scroll-area";

interface Track {
  id: string;
  title: string;
  artist: string;
  src: string;
  cover: string;
}

const AUDIO_BASE_URL =
  "https://incompetech.com/music/royalty-free/mp3-royaltyfree";

const tracks: Track[] = [
  {
    id: "carefree",
    title: "Carefree",
    artist: "Kevin MacLeod",
    src: `${AUDIO_BASE_URL}/Carefree.mp3`,
    cover: "from-amber-300 via-orange-400 to-rose-500",
  },
  {
    id: "lobby-time",
    title: "Lobby Time",
    artist: "Kevin MacLeod",
    src: `${AUDIO_BASE_URL}/Lobby%20Time.mp3`,
    cover: "from-emerald-300 via-teal-500 to-cyan-700",
  },
  {
    id: "easy-lemon",
    title: "Easy Lemon",
    artist: "Kevin MacLeod",
    src: `${AUDIO_BASE_URL}/Easy%20Lemon.mp3`,
    cover: "from-yellow-200 via-lime-300 to-green-500",
  },
];

export default function MediaPlayerPlaylistDemo() {
  const [trackIndex, setTrackIndex] = React.useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = React.useState(false);
  const track = tracks[trackIndex] ?? tracks[0]!;

  function onTrackChange(index: number) {
    setTrackIndex((index + tracks.length) % tracks.length);
    setIsAutoPlaying(true);
  }

  return (
    <figure className="flex w-full max-w-2xl flex-col gap-2">
      <MediaPlayer
        label="Playlist player"
        className="w-full overflow-hidden border bg-background shadow-lg"
      >
        <MediaPlayerAudio
          src={track.src}
          autoPlay={isAutoPlaying}
          onEnded={() => onTrackChange(trackIndex + 1)}
          className="sr-only"
        />
        <MediaPlayerLoading />
        <div className="relative w-full overflow-hidden border-b">
          <div className={cn("h-40 w-full bg-linear-to-br", track.cover)} />
          <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/20 to-transparent" />
          <div className="absolute right-0 bottom-0 left-0 p-4">
            <h2 className="text-2xl font-semibold tracking-tight text-white drop-shadow-lg">
              {track.title}
            </h2>
            <p className="text-sm text-white/90 drop-shadow-md">
              {track.artist}
            </p>
          </div>
        </div>
        <Playlist trackIndex={trackIndex} onTrackChange={onTrackChange} />
        <MediaPlayerControls className="relative flex w-full flex-col gap-2.5">
          <MediaPlayerSeek />
          <div className="flex w-full items-center justify-center gap-2">
            <MediaPlayerTooltip tooltip="Previous track" shortcut="B">
              <Button
                aria-label="Previous track"
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => onTrackChange(trackIndex - 1)}
              >
                <SkipBackIcon />
              </Button>
            </MediaPlayerTooltip>
            <MediaPlayerPlay />
            <MediaPlayerTooltip tooltip="Next track" shortcut="N">
              <Button
                aria-label="Next track"
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => onTrackChange(trackIndex + 1)}
              >
                <SkipForwardIcon />
              </Button>
            </MediaPlayerTooltip>
            <MediaPlayerTime />
            <MediaPlayerVolume className="@max-sm/media-player-controls:hidden" />
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
      <figcaption className="text-xs text-muted-foreground">
        {tracks.map((track) => (
          <span key={track.id} className="block">
            &quot;{track.title}&quot; Kevin MacLeod (
            <a
              href="https://incompetech.com"
              className="underline underline-offset-4"
            >
              incompetech.com
            </a>
            ), licensed under Creative Commons:{" "}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              className="underline underline-offset-4"
            >
              By Attribution 4.0
            </a>
            .
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

interface PlaylistProps {
  trackIndex: number;
  onTrackChange: (index: number) => void;
}

function Playlist({ trackIndex, onTrackChange }: PlaylistProps) {
  const store = useMediaPlayer();
  const isPaused = useMediaPlayer((state) => state.paused);

  useHotkey({ keys: "b", onActivate: () => onTrackChange(trackIndex - 1) });
  useHotkey({ keys: "n", onActivate: () => onTrackChange(trackIndex + 1) });

  return (
    <div className="w-full">
      <div className="flex items-center border-b px-4 py-3">
        <div className="flex flex-1 items-center gap-2">
          <h3 className="text-lg font-medium tracking-tight">Playlist</h3>
          <ListMusicIcon className="size-4" />
        </div>
        <span className="text-sm text-muted-foreground">
          {`${trackIndex + 1} / ${tracks.length}`}
        </span>
      </div>
      <ScrollArea className="max-h-[200px]">
        {tracks.map((track, index) => {
          const isCurrent = index === trackIndex;
          const isPlaying = isCurrent && !isPaused;

          return (
            <Button
              key={track.id}
              variant="ghost"
              aria-pressed={isPlaying}
              className={cn(
                "group h-auto w-full rounded-none px-4 py-3 text-left",
                isCurrent && "bg-accent",
              )}
              onClick={() => {
                if (!isCurrent) onTrackChange(index);
                else if (isPaused) void store.play();
                else store.pause();
              }}
            >
              <div
                className={cn(
                  "aspect-square size-9 rounded bg-linear-to-br",
                  track.cover,
                )}
              />
              <div className="flex flex-1 flex-col">
                <span
                  className={cn(
                    "leading-tight font-medium",
                    isCurrent && "text-primary",
                  )}
                >
                  {track.title}
                </span>
                <span className="text-sm text-muted-foreground">
                  {track.artist}
                </span>
              </div>
              {isPlaying ? (
                <PauseCircleIcon className="size-6 text-primary" />
              ) : (
                <PlayCircleIcon
                  className={cn(
                    "size-6 text-muted-foreground",
                    !isCurrent &&
                      "opacity-0 transition-opacity group-hover:opacity-100",
                  )}
                />
              )}
            </Button>
          );
        })}
      </ScrollArea>
    </div>
  );
}
