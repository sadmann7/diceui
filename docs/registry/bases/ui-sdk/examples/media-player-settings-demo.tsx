import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";

import {
  MediaPlayer,
  MediaPlayerCaptions,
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
  MediaPlayerShortcuts,
  MediaPlayerStatusIndicator,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
  MediaPlayerVolumeIndicator,
} from "@/registry/bases/ui-sdk/ui/media-player";

const PLAYBACK_ID = "Sc89iWAyNkhJ3P1rQ02nrEdCFTnfT01CZ2KmaEcxXfB008";
const CHAPTERS_SRC =
  "https://media-chrome.mux.dev/examples/vanilla/vtt/elephantsdream/chapters.vtt";

export default function MediaPlayerSettingsDemo() {
  return (
    <div className="w-full">
      <MediaPlayer className="aspect-video" autoHide>
        <MediaPlayerVideo
          render={
            <HlsJsVideo
              src={`https://stream.mux.com/${PLAYBACK_ID}.m3u8`}
              poster={`https://image.mux.com/${PLAYBACK_ID}/thumbnail.webp?width=1280&time=75`}
              crossOrigin=""
            >
              <track default kind="chapters" src={CHAPTERS_SRC} />
              <track
                default
                kind="metadata"
                label="thumbnails"
                src={`https://image.mux.com/${PLAYBACK_ID}/storyboard.vtt`}
              />
            </HlsJsVideo>
          }
        />
        <MediaPlayerLoading />
        <MediaPlayerError />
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
              <MediaPlayerTime />
            </div>
            <div className="flex items-center gap-2">
              <MediaPlayerCaptions className="@max-sm/media-player-controls:hidden" />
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
