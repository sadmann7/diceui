import type { Button } from "@/registry/bases/ui-sdk/ui/button";
import type {
  DropdownMenu,
  DropdownMenuContent,
} from "@/registry/bases/ui-sdk/ui/dropdown-menu";
import type { EmptyCompProps, EmptyProps, RenderProps } from "@/types";

type ButtonProps = React.ComponentProps<typeof Button>;

interface MediaPlayerMenuProps
  extends
    Pick<
      React.ComponentProps<typeof DropdownMenu>,
      "open" | "defaultOpen" | "onOpenChange" | "modal"
    >,
    Pick<React.ComponentProps<typeof DropdownMenuContent>, "sideOffset">,
    Omit<EmptyCompProps<ButtonProps, "button">, "render"> {}

export interface MediaPlayerProps extends EmptyProps<"div"> {
  /**
   * The accessible label of the player.
   *
   * ```ts
   * <MediaPlayer label="Product tour" />
   * ```
   *
   * @default "Media player"
   */
  label?: string;

  /**
   * The text direction of the player.
   *
   * ```ts
   * <MediaPlayer dir="rtl" />
   * ```
   */
  dir?: "ltr" | "rtl";

  /**
   * The `localStorage` key that saves the volume, mute, speed, captions and position for the next visit.
   *
   * ```ts
   * <MediaPlayer storageKey="course-player" />
   * ```
   */
  storageKey?: string;

  /**
   * The playback rates offered by the speed and settings menus, and stepped through with `<` and `>`.
   *
   * ```ts
   * <MediaPlayer speeds={[0.5, 1, 1.5, 2]} />
   * ```
   *
   * @default [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
   */
  speeds?: number[];

  /**
   * Whether the controls hide after a few seconds of inactivity during playback.
   *
   * ```ts
   * <MediaPlayer autoHide />
   * ```
   *
   * @default false
   */
  autoHide?: boolean;

  /**
   * Whether the controls and keyboard shortcuts are disabled.
   *
   * ```ts
   * <MediaPlayer disabled={isLoading} />
   * ```
   *
   * @default false
   */
  disabled?: boolean;

  /**
   * Whether to show the tooltips on the controls.
   *
   * ```ts
   * <MediaPlayer showTooltip={false} />
   * ```
   *
   * @default true
   */
  showTooltip?: boolean;

  /**
   * The delay in milliseconds before a control's tooltip opens.
   *
   * ```ts
   * <MediaPlayer tooltipDelay={300} />
   * ```
   *
   * @default 600
   */
  tooltipDelay?: number;

  /**
   * The distance in pixels between a control and its tooltip.
   *
   * ```ts
   * <MediaPlayer tooltipSideOffset={15} />
   * ```
   *
   * @default 10
   */
  tooltipSideOffset?: number;
}

export interface MediaPlayerVideoProps
  extends EmptyProps<"video">, RenderProps {
  /**
   * The highest resolution `HlsJsVideo` picks on its own, or `null` to leave it uncapped.
   *
   * ```ts
   * <MediaPlayerVideo
   *   maxAutoResolution="1080p"
   *   render={<HlsJsVideo src="https://example.com/stream.m3u8" />}
   * />
   * ```
   *
   * @default "720p"
   */
  maxAutoResolution?:
    | "270p"
    | "360p"
    | "480p"
    | "540p"
    | "720p"
    | "1080p"
    | "1440p"
    | "2160p"
    | null;
}

export interface MediaPlayerAudioProps
  extends EmptyProps<"audio">, RenderProps {}

export interface MediaPlayerControlsProps extends EmptyProps<"div"> {}

export interface MediaPlayerControlsOverlayProps extends EmptyProps<"div"> {}

export interface MediaPlayerLoadingProps
  extends EmptyProps<"div">, RenderProps {
  /**
   * The delay in milliseconds before the loading indicator shows.
   *
   * ```ts
   * <MediaPlayerLoading delayMs={250} />
   * ```
   *
   * @default 500
   */
  delayMs?: number;
}

export interface MediaPlayerErrorProps extends EmptyProps<"div"> {
  /**
   * The title of the error dialog.
   *
   * ```ts
   * <MediaPlayerError label="Playback failed" />
   * ```
   *
   * @default "Something went wrong."
   */
  label?: React.ReactNode;

  /**
   * The description of the error dialog. Falls back to the media error's message.
   *
   * ```ts
   * <MediaPlayerError description="Check your connection and try again." />
   * ```
   */
  description?: React.ReactNode;
}

export interface MediaPlayerVolumeIndicatorProps extends EmptyProps<"div"> {}

export interface MediaPlayerSeekIndicatorProps extends EmptyProps<"div"> {}

export interface MediaPlayerStatusIndicatorProps extends EmptyProps<"div"> {}

export interface MediaPlayerPlayProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {}

export interface MediaPlayerSeekBackwardProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {
  /**
   * The number of seconds to seek backward.
   *
   * ```ts
   * <MediaPlayerSeekBackward seconds={10} />
   * ```
   *
   * @default 5
   */
  seconds?: number;
}

export interface MediaPlayerSeekForwardProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {
  /**
   * The number of seconds to seek forward.
   *
   * ```ts
   * <MediaPlayerSeekForward seconds={15} />
   * ```
   *
   * @default 10
   */
  seconds?: number;
}

export interface MediaPlayerSeekProps extends EmptyProps<"div"> {
  /**
   * Whether to show the current time and duration next to the slider.
   *
   * ```ts
   * <MediaPlayerSeek showTime />
   * ```
   *
   * @default false
   */
  showTime?: boolean;

  /**
   * Whether to show the chapter separators and chapter title.
   *
   * ```ts
   * <MediaPlayerSeek showChapter={false} />
   * ```
   *
   * @default true
   */
  showChapter?: boolean;

  /**
   * Whether to show the preview with the thumbnail, chapter title and time.
   *
   * ```ts
   * <MediaPlayerSeek showTooltip={false} />
   * ```
   *
   * @default true
   */
  showTooltip?: boolean;

  /**
   * How often, in milliseconds, the slider seeks the media while the thumb is dragged.
   *
   * ```ts
   * <MediaPlayerSeek changeThrottle={100} />
   * ```
   *
   * @default 250
   */
  changeThrottle?: number;

  /**
   * The step in seconds for arrow keys on the slider.
   *
   * @default 1
   */
  step?: number;

  /**
   * The step in seconds for Page Up and Page Down on the slider.
   *
   * @default 10
   */
  largeStep?: number;
}

export interface MediaPlayerVolumeProps extends EmptyProps<"div"> {
  /**
   * Whether the slider stays collapsed until the volume control is hovered or focused.
   *
   * ```ts
   * <MediaPlayerVolume expandable />
   * ```
   *
   * @default false
   */
  expandable?: boolean;
}

export interface MediaPlayerTimeProps extends EmptyProps<"span"> {
  /**
   * What the time shows.
   * - `progress`: The current time and the duration.
   * - `remaining`: The time left.
   * - `duration`: The duration.
   *
   * ```ts
   * <MediaPlayerTime variant="remaining" />
   * ```
   *
   * @default "progress"
   */
  variant?: "progress" | "remaining" | "duration";
}

export interface MediaPlayerPlaybackSpeedProps extends MediaPlayerMenuProps {}

export interface MediaPlayerSettingsProps extends MediaPlayerMenuProps {}

export interface MediaPlayerLoopProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {}

export interface MediaPlayerFullscreenProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {}

export interface MediaPlayerPiPProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {}

export interface MediaPlayerAirPlayProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {}

export interface MediaPlayerCastProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {}

export interface MediaPlayerCaptionsProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {}

export interface MediaPlayerDownloadProps extends EmptyCompProps<
  ButtonProps,
  "button"
> {}

export interface MediaPlayerShortcutsProps extends EmptyProps<"div"> {
  /**
   * Whether the shortcuts dialog is open.
   *
   * ```ts
   * <MediaPlayerShortcuts open={open} onOpenChange={setOpen} />
   * ```
   */
  open?: boolean;

  /**
   * Whether the shortcuts dialog is open on the first render.
   *
   * ```ts
   * <MediaPlayerShortcuts defaultOpen />
   * ```
   *
   * @default false
   */
  defaultOpen?: boolean;

  /**
   * Called when the dialog opens or closes, from `?`, Escape or the close button.
   *
   * ```ts
   * <MediaPlayerShortcuts onOpenChange={(open) => console.log({ open })} />
   * ```
   */
  onOpenChange?: (open: boolean) => void;
}

export interface MediaPlayerTooltipProps {
  /**
   * The tooltip's label. Falls back to the trigger's accessible label.
   *
   * ```ts
   * <MediaPlayerTooltip tooltip="Share">
   *   <Button>Share</Button>
   * </MediaPlayerTooltip>
   * ```
   */
  tooltip?: React.ReactNode;

  /**
   * The keyboard shortcut shown next to the label. Falls back to the trigger's `aria-keyshortcuts`.
   *
   * ```ts
   * <MediaPlayerTooltip tooltip="Share" shortcut="S">
   *   <Button>Share</Button>
   * </MediaPlayerTooltip>
   * ```
   */
  shortcut?: string | string[];

  /**
   * The side of the trigger the tooltip opens on.
   *
   * @default "top"
   */
  side?: "top" | "right" | "bottom" | "left";

  /** The trigger element. */
  children: React.ReactElement;
}
