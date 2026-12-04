import {
  MediaPlayer,
  MediaPlayerControls,
  MediaPlayerControlsOverlay,
  MediaPlayerFullscreen,
  MediaPlayerPiP,
  MediaPlayerPlay,
  MediaPlayerPlaybackSpeed,
  MediaPlayerSeek,
  MediaPlayerSeekBackward,
  MediaPlayerSeekForward,
  MediaPlayerSettings,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
} from "@/registry/bases/radix/ui/media-player";

const VIDEO_SRC =
  "https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4";

export default function MediaPlayerDemo() {
  return (
    <div className="w-full">
      <MediaPlayer>
        <MediaPlayerVideo src={VIDEO_SRC} preload="metadata" />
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
              <MediaPlayerTime className="@max-[14rem]/media-player-controls:hidden" />
            </div>
            <div className="flex items-center gap-2">
              <MediaPlayerPlaybackSpeed className="@max-sm/media-player-controls:hidden" />
              <MediaPlayerSettings className="@sm/media-player-controls:hidden" />
              <MediaPlayerPiP className="@max-sm/media-player-controls:hidden" />
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
    </div>
  );
}
