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
} from "@/registry/bases/radix/ui/media-player";

const AUDIO_SRC =
  "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Carefree.mp3";

export default function MediaPlayerAudioDemo() {
  return (
    <figure className="flex w-full flex-col gap-2">
      <MediaPlayer label="Carefree by Kevin MacLeod" className="h-20">
        <MediaPlayerAudio src={AUDIO_SRC} className="sr-only" />
        <MediaPlayerControls className="flex-col items-start gap-2.5">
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
      <figcaption className="text-xs text-muted-foreground">
        &quot;Carefree&quot; Kevin MacLeod (
        <a
          href="https://incompetech.com"
          className="underline underline-offset-4"
        >
          incompetech.com
        </a>
        ), licensed under Creative Commons:{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          className="underline underline-offset-4"
        >
          By Attribution 4.0
        </a>
        .
      </figcaption>
    </figure>
  );
}
