import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";

import {
  MediaPlayer,
  MediaPlayerControls,
  MediaPlayerControlsOverlay,
  MediaPlayerError,
  MediaPlayerFullscreen,
  MediaPlayerLoading,
  MediaPlayerPiP,
  MediaPlayerPlay,
  MediaPlayerSeek,
  MediaPlayerSeekBackward,
  MediaPlayerSeekForward,
  MediaPlayerSettings,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
  MediaPlayerVolumeIndicator,
} from "@/registry/bases/base/ui/media-player";

export default function MediaPlayerHlsDemo() {
  return (
    <figure className="flex w-full flex-col gap-2">
      <MediaPlayer className="aspect-video" autoHide>
        <MediaPlayerVideo
          render={
            <HlsJsVideo src="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8" />
          }
        />
        <MediaPlayerLoading />
        <MediaPlayerError />
        <MediaPlayerVolumeIndicator />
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
              <MediaPlayerPiP className="@max-sm/media-player-controls:hidden" />
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
      <figcaption className="text-xs text-muted-foreground">
        Big Buck Bunny, (c) copyright 2008, Blender Foundation /{" "}
        <a
          href="https://www.bigbuckbunny.org"
          className="underline underline-offset-4"
        >
          www.bigbuckbunny.org
        </a>
        , licensed under{" "}
        <a
          href="https://creativecommons.org/licenses/by/3.0/"
          className="underline underline-offset-4"
        >
          CC BY 3.0
        </a>
        . Stream from Mux&apos;s{" "}
        <a
          href="https://test-streams.mux.dev"
          className="underline underline-offset-4"
        >
          test streams
        </a>
        .
      </figcaption>
    </figure>
  );
}
