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
} from "@/registry/bases/ui-sdk/ui/media-player";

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
    <div className="w-full">
      <MediaPlayer className="aspect-[40/17]" autoHide>
        <React.Suspense fallback={null}>
          <MediaPlayerVideo
            render={
              <ShakaVideo source={source} poster="/images/sintel-poster.webp" />
            }
          />
        </React.Suspense>
        <MediaPlayerLoading />
        <MediaPlayerError />
        <MediaPlayerControls className="flex-col items-start gap-1 sm:gap-2.5">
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
    </div>
  );
}
