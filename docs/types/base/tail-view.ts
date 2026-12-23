import type { EmptyProps } from "@/types";

export interface TailViewProps extends EmptyProps<"div"> {
  /**
   * The lines, oldest first. Pass a new array when lines are added.
   */
  lines: readonly TLine[];

  /**
   * The number of the first line in `lines`. Raise it by the number of lines you drop from the start.
   * @default 1
   */
  firstLineNumber?: number;

  /**
   * Returns the text of a line for the filter. Needed when lines aren't strings.
   */
  getLineText?: (line: TLine) => string;

  /**
   * Change it when `getLineText` returns other text for the same lines, so the filter searches them all again. Otherwise only new lines are searched.
   */
  lineTextKey?: string | number;

  /**
   * The controlled filter. Only lines that contain it are shown, ignoring case.
   */
  filter?: string;

  /**
   * The filter when initially rendered.
   * @default ""
   */
  defaultFilter?: string;

  /**
   * Event handler called when the filter changes.
   */
  onFilterChange?: (filter: string) => void;

  /**
   * Whether new lines are followed, when controlled.
   */
  follow?: boolean;

  /**
   * Whether new lines are followed when initially rendered.
   * @default true
   */
  defaultFollow?: boolean;

  /**
   * Event handler called when following pauses or resumes.
   */
  onFollowChange?: (follow: boolean) => void;
}

/** The type of one line. */
type TLine = unknown;

export interface TailViewToolbarProps extends EmptyProps<"div"> {}

export interface TailViewFilterProps extends EmptyProps<"input"> {
  /**
   * The placeholder, which also names the input unless you set `aria-label`.
   * @default "Filter lines"
   */
  placeholder?: string;

  /**
   * Content at the end of the input.
   */
  children?: React.ReactNode;
}

export interface TailViewStatusProps extends Omit<
  EmptyProps<"div">,
  "children"
> {
  /**
   * Returns the text to show instead of "8,017 matches · following".
   */
  children?: (state: {
    count: number;
    total: number;
    filter: string;
    isFollowing: boolean;
  }) => React.ReactNode;
}

export interface TailViewContentProps extends EmptyProps<"div"> {}

export interface TailViewLinesProps extends Omit<
  EmptyProps<"div">,
  "children"
> {
  /**
   * Whether long lines wrap instead of scrolling sideways.
   * @default false
   */
  wrap?: boolean;

  /**
   * Renders one line, usually as a `TailViewLine`. Without it, each line shows its text.
   */
  children?: (line: TLine, lineNumber: number) => React.ReactNode;
}

export interface TailViewLineProps extends EmptyProps<"div"> {}

export interface TailViewLineNumberProps extends EmptyProps<"span"> {}

export interface TailViewLineTextProps extends Omit<
  EmptyProps<"span">,
  "children"
> {
  /**
   * The text, where the filter's matches are highlighted.
   */
  children: string;
}

export interface TailViewEmptyProps extends Omit<
  EmptyProps<"div">,
  "children"
> {
  /**
   * The message, or a function that receives the filter and returns it.
   */
  children?: React.ReactNode | ((filter: string) => React.ReactNode);
}

export interface TailViewJumpProps extends Omit<
  EmptyProps<"button">,
  "children"
> {
  /**
   * The label, or a function that receives the number of new lines and returns it.
   */
  children?: React.ReactNode | ((newCount: number) => React.ReactNode);
}

export interface TailViewAnnouncerProps extends Omit<
  EmptyProps<"div">,
  "children"
> {
  /**
   * Returns what to announce for the lines added since the last call, or nothing to stay quiet.
   */
  getMessage: (newLines: readonly TLine[]) => string | null | undefined;

  /**
   * The least time between two announcements, in milliseconds.
   * @default 1000
   */
  interval?: number;
}
