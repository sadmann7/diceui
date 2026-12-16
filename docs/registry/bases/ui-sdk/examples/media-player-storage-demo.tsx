import { MuxVideo } from "@videojs/react/media/mux-video/spf";

import {
  MediaPlayer,
  MediaPlayerCaptions,
  MediaPlayerControls,
  MediaPlayerControlsOverlay,
  MediaPlayerFullscreen,
  MediaPlayerPlay,
  MediaPlayerSeek,
  MediaPlayerSeekBackward,
  MediaPlayerSeekForward,
  MediaPlayerSettings,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
} from "@/registry/bases/ui-sdk/ui/media-player";

const PLAYBACK_ID = "Sc89iWAyNkhJ3P1rQ02nrEdCFTnfT01CZ2KmaEcxXfB008";

export default function MediaPlayerStorageDemo() {
  return (
    <div className="w-full">
      <MediaPlayer storageKey="media-player-storage-demo">
        <MediaPlayerVideo
          className="aspect-video"
          render={
            <MuxVideo
              source={{ playbackId: PLAYBACK_ID }}
              poster={`https://image.mux.com/${PLAYBACK_ID}/thumbnail.webp?width=1280&time=75`}
              preload="metadata"
              crossOrigin=""
            />
          }
        />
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
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
    </div>
  );
}
