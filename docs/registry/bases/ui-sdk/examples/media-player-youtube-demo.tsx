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
} from "@/registry/bases/ui-sdk/ui/media-player";

export default function MediaPlayerYouTubeDemo() {
  return (
    <div className="w-full">
      <MediaPlayer className="aspect-video" autoHide>
        <MediaPlayerVideo
          render={
            <YouTubeVideo src="https://www.youtube.com/watch?v=aqz-KE-bpKQ" />
          }
        />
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
              <MediaPlayerPiP className="@max-sm/media-player-controls:hidden" />
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
    </div>
  );
}
