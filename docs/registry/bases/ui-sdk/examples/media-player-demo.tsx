import {
  MediaPlayer,
  MediaPlayerAirPlay,
  MediaPlayerCast,
  MediaPlayerControls,
  MediaPlayerControlsOverlay,
  MediaPlayerFullscreen,
  MediaPlayerPiP,
  MediaPlayerPlay,
  MediaPlayerPlaybackSpeed,
  MediaPlayerSeek,
  MediaPlayerSeekBackward,
  MediaPlayerSeekForward,
  MediaPlayerSeekIndicator,
  MediaPlayerSettings,
  MediaPlayerShortcuts,
  MediaPlayerStatusIndicator,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
  MediaPlayerVolumeIndicator,
} from "@/registry/bases/ui-sdk/ui/media-player";

const PLAYBACK_ID = "VcmKA6aqzIzlg3MayLJDnbF55kX00mds028Z65QxvBYaA";
const VIDEO_SRC = `https://stream.mux.com/${PLAYBACK_ID}/high.mp4`;
const POSTER_SRC = `https://image.mux.com/${PLAYBACK_ID}/thumbnail.webp?width=1280&time=54`;

export default function MediaPlayerDemo() {
  return (
    <div className="w-full">
      <MediaPlayer>
        <MediaPlayerVideo
          className="aspect-video"
          src={VIDEO_SRC}
          poster={POSTER_SRC}
          preload="metadata"
        />
        <MediaPlayerVolumeIndicator />
        <MediaPlayerSeekIndicator />
        <MediaPlayerStatusIndicator />
        <MediaPlayerShortcuts />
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
              <MediaPlayerAirPlay className="@max-md/media-player-controls:hidden" />
              <MediaPlayerCast className="@max-md/media-player-controls:hidden" />
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
    </div>
  );
}
