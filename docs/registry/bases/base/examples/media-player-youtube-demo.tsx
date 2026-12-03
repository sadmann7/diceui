import { YouTubeVideo } from "@videojs/react/media/youtube-video";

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
} from "@/registry/bases/base/ui/media-player";

export default function MediaPlayerYouTubeDemo() {
  return (
    <figure className="flex w-full flex-col gap-2">
      <MediaPlayer className="aspect-video" autoHide>
        <MediaPlayerVideo
          render={
            <YouTubeVideo src="https://www.youtube.com/watch?v=eRsGyueVLvQ" />
          }
        />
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
              <MediaPlayerPiP className="@max-sm/media-player-controls:hidden" />
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
      <figcaption className="text-xs text-muted-foreground">
        Sintel, © copyright Blender Foundation |{" "}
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
