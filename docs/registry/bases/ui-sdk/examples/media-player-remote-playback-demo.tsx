import { GoogleCast } from "@videojs/react/extensions/google-cast";

import {
  MediaPlayer,
  MediaPlayerAirPlay,
  MediaPlayerCast,
  MediaPlayerControls,
  MediaPlayerControlsOverlay,
  MediaPlayerFullscreen,
  MediaPlayerPlay,
  MediaPlayerSeek,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
} from "@/registry/bases/ui-sdk/ui/media-player";

const PLAYBACK_ID = "VcmKA6aqzIzlg3MayLJDnbF55kX00mds028Z65QxvBYaA";
const VIDEO_SRC = `https://stream.mux.com/${PLAYBACK_ID}/high.mp4`;
const POSTER_SRC = `https://image.mux.com/${PLAYBACK_ID}/thumbnail.webp?width=1280&time=54`;

export default function MediaPlayerRemotePlaybackDemo() {
  return (
    <div className="w-full">
      <MediaPlayer>
        <MediaPlayerVideo
          className="aspect-video"
          src={VIDEO_SRC}
          poster={POSTER_SRC}
          preload="metadata"
        />
        <GoogleCast />
        <MediaPlayerControls className="flex-col items-start gap-1 sm:gap-2.5">
          <MediaPlayerControlsOverlay />
          <MediaPlayerSeek />
          <div className="flex w-full items-center gap-2">
            <div className="flex flex-1 items-center gap-2">
              <MediaPlayerPlay />
              <MediaPlayerVolume expandable />
              <MediaPlayerTime />
            </div>
            <div className="flex items-center gap-2">
              <MediaPlayerAirPlay />
              <MediaPlayerCast />
              <MediaPlayerFullscreen />
            </div>
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
    </div>
  );
}
