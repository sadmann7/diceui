import type { Direction, Orientation, RenderProps } from "@/types";

export interface ScrollSpyProps extends RenderProps {
  /**
   * The controlled active section ID.
   *
   * ```ts
   * value="introduction"
   * ```
   */
  value?: string;

  /**
   * The default active section ID for uncontrolled usage.
   *
   * @default undefined
   */
  defaultValue?: string;

  /**
   * Event handler called when the active section changes.
   *
   * ```ts
   * onValueChange={(value) => {
   *   console.log(value);
   * }}
   * ```
   */
  onValueChange?: (value: string) => void;

  /**
   * Root margin for the intersection observer, which adjusts when sections become active.
   *
   * ```ts
   * rootMargin="-100px 0px 0px 0px"
   * ```
   *
   * @default undefined
   */
  rootMargin?: string;

  /**
   * Intersection threshold for detecting visibility.
   *
   * ```ts
   * threshold={0.5}
   * ```
   *
   * @default 0.1
   */
  threshold?: number | number[];

  /**
   * Scroll offset when navigating to sections, such as the height of a fixed header.
   *
   * ```ts
   * offset={100}
   * ```
   *
   * @default 0
   */
  offset?: number;

  /**
   * Scroll behavior when navigating to sections.
   * Respects user preferences by default - uses `"instant"` if `prefers-reduced-motion` is set to `reduce`, otherwise `"smooth"`.
   *
   * ```ts
   * scrollBehavior="smooth"
   * ```
   *
   * @default "instant" if reduced motion, "smooth" otherwise
   */
  scrollBehavior?: ScrollBehavior;

  /**
   * The direction of the scrollspy.
   *
   * ```ts
   * dir="rtl"
   * ```
   *
   * @default inherited from the page
   */
  dir?: Direction;

  /**
   * The orientation of the scrollspy.
   *
   * ```ts
   * orientation="vertical"
   * ```
   *
   * @default "horizontal"
   */
  orientation?: Orientation;

  /**
   * An optional scroll container where the scroll observation should happen.
   * If not provided, uses the window scroll.
   *
   * ```tsx
   * const [scrollContainer, setScrollContainer] = useState<HTMLDivElement | null>(null);
   *
   * <ScrollSpy scrollContainer={scrollContainer}>
   *   <ScrollSpyViewport ref={setScrollContainer} className="h-screen overflow-y-auto">
   *     // content
   *   </ScrollSpyViewport>
   * </ScrollSpy>
   * ```
   */
  scrollContainer?: HTMLElement | null;
}

export interface ScrollSpyNavProps extends RenderProps {}

export interface ScrollSpyLinkProps extends RenderProps {
  /**
   * The unique value that links the link with the section.
   *
   * ```ts
   * value="introduction"
   * ```
   */
  value: string;
}

export interface ScrollSpyViewportProps extends RenderProps {}

export interface ScrollSpySectionProps extends RenderProps {
  /**
   * The unique value that links the section with the link.
   *
   * ```ts
   * value="introduction"
   * ```
   */
  value: string;
}
