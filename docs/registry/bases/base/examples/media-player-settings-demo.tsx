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
  MediaPlayerSettings,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
  MediaPlayerVolumeIndicator,
} from "@/registry/bases/base/ui/media-player";

const PLAYBACK_ID = "Sc89iWAyNkhJ3P1rQ02nrEdCFTnfT01CZ2KmaEcxXfB008";
const CHAPTERS_SRC =
  "https://media-chrome.mux.dev/examples/vanilla/vtt/elephantsdream/chapters.vtt";

export default function MediaPlayerSettingsDemo() {
  return (
    <figure className="flex w-full flex-col gap-2">
      <MediaPlayer className="aspect-video" autoHide>
        <MediaPlayerVideo
          render={
            <HlsJsVideo
              src={`https://stream.mux.com/${PLAYBACK_ID}.m3u8`}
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
              <MediaPlayerCaptions className="@max-sm/media-player-controls:hidden" />
              <MediaPlayerSettings />
              <MediaPlayerPiP className="@max-sm/media-player-controls:hidden" />
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
      <figcaption className="text-xs text-muted-foreground">
        Elephants Dream, (c) copyright 2006, Blender Foundation / Netherlands
        Media Art Institute /{" "}
        <a
          href="https://www.elephantsdream.org"
          className="underline underline-offset-4"
        >
          www.elephantsdream.org
        </a>
        , licensed under{" "}
        <a
          href="https://creativecommons.org/licenses/by/2.5/"
          className="underline underline-offset-4"
        >
          CC BY 2.5
        </a>
        . Stream, subtitles and thumbnails from Mux&apos;s{" "}
        <a
          href="https://www.media-chrome.org"
          className="underline underline-offset-4"
        >
          Media Chrome
        </a>{" "}
        examples, chapters by Owen Edwards under CC BY 2.5.
      </figcaption>
    </figure>
  );
}
