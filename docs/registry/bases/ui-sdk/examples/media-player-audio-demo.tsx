import {
  MediaPlayer,
  MediaPlayerAudio,
  MediaPlayerControls,
  MediaPlayerLoop,
  MediaPlayerPlay,
  MediaPlayerPlaybackSpeed,
  MediaPlayerSeek,
  MediaPlayerSeekBackward,
  MediaPlayerSeekForward,
  MediaPlayerVolume,
} from "@/registry/bases/ui-sdk/ui/media-player";

const AUDIO_SRC =
  "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Carefree.mp3";

export default function MediaPlayerAudioDemo() {
  return (
    <div className="w-full">
      <MediaPlayer label="Carefree by Kevin MacLeod" className="h-20">
        <MediaPlayerAudio src={AUDIO_SRC} className="sr-only" />
        <MediaPlayerControls className="flex-col items-start gap-1 sm:gap-2.5">
          <MediaPlayerSeek showTime />
          <div className="flex w-full items-center justify-center gap-2">
            <MediaPlayerSeekBackward />
            <MediaPlayerPlay />
            <MediaPlayerSeekForward />
            <MediaPlayerVolume className="@max-sm/media-player-controls:hidden" />
            <MediaPlayerPlaybackSpeed className="@max-sm/media-player-controls:hidden" />
            <MediaPlayerLoop />
          </div>
        </MediaPlayerControls>
      </MediaPlayer>
    </div>
  );
}
