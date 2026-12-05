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
  MediaPlayerSeekIndicator,
  MediaPlayerSettings,
  MediaPlayerStatusIndicator,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
  MediaPlayerVolumeIndicator,
} from "@/registry/bases/base/ui/media-player";

const VIDEO_SRC =
  "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel-multi-lang.ism/.m3u8";

export default function MediaPlayerAudioTrackDemo() {
  return (
    <div className="w-full">
      <MediaPlayer className="aspect-[56/25]" autoHide>
        <MediaPlayerVideo
          render={
            <HlsJsVideo
              src={VIDEO_SRC}
              poster="/images/tears-of-steel-poster.webp"
            />
          }
        />
        <MediaPlayerLoading />
        <MediaPlayerError />
        <MediaPlayerVolumeIndicator />
        <MediaPlayerSeekIndicator />
        <MediaPlayerStatusIndicator />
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
