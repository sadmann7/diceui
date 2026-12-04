"use client";

import * as React from "react";

import {
  MediaPlayer,
  MediaPlayerControls,
  MediaPlayerControlsOverlay,
  MediaPlayerError,
  MediaPlayerFullscreen,
  MediaPlayerLoading,
  MediaPlayerPlay,
  MediaPlayerSeek,
  MediaPlayerSeekBackward,
  MediaPlayerSeekForward,
  MediaPlayerSettings,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
} from "@/registry/bases/radix/ui/media-player";

const ShakaVideo = React.lazy(() =>
  import("@videojs/react/media/shaka-video").then((mod) => ({
    default: mod.ShakaVideo,
  })),
);

const source = {
  src: "https://storage.googleapis.com/shaka-demo-assets/sintel-widevine/dash.mpd",
  drm: {
    "com.widevine.alpha": {
      licenseUrl: "https://proxy.uat.widevine.com/proxy",
    },
  },
};

export default function MediaPlayerDrmDemo() {
  return (
    <figure className="flex w-full flex-col gap-2">
      <MediaPlayer className="aspect-video" autoHide>
        <React.Suspense fallback={null}>
          <MediaPlayerVideo asChild>
            <ShakaVideo source={source} />
          </MediaPlayerVideo>
        </React.Suspense>
        <MediaPlayerLoading />
        <MediaPlayerError />
        <MediaPlayerControls className="flex-col items-start gap-2.5">
          <MediaPlayerControlsOverlay />
          <MediaPlayerSeek />
          <div className="flex w-full items-center gap-2">
            <div className="flex flex-1 items-center gap-2">
              <MediaPlayerPlay />
              <MediaPlayerSeekBackward className="@max-md/media-player-controls:hidden" />
              <MediaPlayerSeekForward className="@max-md/media-player-controls:hidden" />
              <MediaPlayerVolume
                expandable
                className="@max-sm/media-player-controls:hidden"
              />
              <MediaPlayerTime />
            </div>
            <div className="flex items-center gap-2">
              <MediaPlayerSettings />
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
      <figcaption className="text-xs text-muted-foreground">
        Widevine plays in Chrome, Edge and Firefox, not Safari. Sintel, ©
        copyright Blender Foundation |{" "}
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
        . Stream and license server from Google&apos;s{" "}
        <a
          href="https://shaka-player-demo.appspot.com"
          className="underline underline-offset-4"
        >
          Shaka Player demo
        </a>
        .
      </figcaption>
    </figure>
  );
}
