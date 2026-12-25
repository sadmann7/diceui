"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { NOOP } from "@base-ui/utils/empty";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useAnimationFrame } from "@base-ui/utils/useAnimationFrame";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useTimeout } from "@base-ui/utils/useTimeout";
import { cn } from "cn";
import * as React from "react";

import { useDirection } from "@/registry/bases/base/ui/direction";

const ROOT_NAME = "ScrollSpy";
const NAV_NAME = "ScrollSpyNav";
const LINK_NAME = "ScrollSpyLink";
const VIEWPORT_NAME = "ScrollSpyViewport";
const SECTION_NAME = "ScrollSpySection";

type Direction = "ltr" | "rtl";
type Orientation = "horizontal" | "vertical";

type LinkElement = HTMLAnchorElement;
type SectionElement = HTMLDivElement;

function getDefaultScrollBehavior(): ScrollBehavior {
  if (typeof window === "undefined") return "smooth";
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "instant"
    : "smooth";
}

interface StoreState {
  value: string;
}

interface StoreContext {
  isValueControlled: boolean;
  onValueChange: (value: string) => void;
}

const selectors = {
  value: (state: StoreState) => state.value,
};

type Store = ReturnType<typeof createStore>;

function createStore(state: StoreState) {
  const store = new ReactStore<StoreState, StoreContext, typeof selectors>(
    state,
    { isValueControlled: false, onValueChange: NOOP },
    selectors,
  );
  let requestedValue = state.value;

  function setContext(context: Partial<StoreContext>) {
    Object.assign(store.context, context);
  }

  function setValue(value: string) {
    if (Object.is(store.state.value, value)) return;
    requestedValue = value;
    if (value) store.context.onValueChange(value);
    if (!store.context.isValueControlled) store.set("value", value);
  }

  function syncValue(value: string) {
    const isRequested = Object.is(requestedValue, value);
    requestedValue = value;
    store.set("value", value);
    return isRequested;
  }

  return Object.assign(store, { setContext, setValue, syncValue });
}

const StoreContext = React.createContext<Store | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface ScrollSpyContextValue {
  offset: number;
  scrollBehavior: ScrollBehavior;
  dir: Direction;
  orientation: Orientation;
  scrollContainer: HTMLElement | null;
  isScrollingRef: React.RefObject<boolean>;
  onSectionRegister: (id: string, element: SectionElement) => void;
  onSectionUnregister: (id: string) => void;
  onScrollToSection: (sectionId: string) => void;
}

const ScrollSpyContext = React.createContext<ScrollSpyContextValue | null>(
  null,
);

function useScrollSpyContext(consumerName: string) {
  const context = React.useContext(ScrollSpyContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface ScrollSpyProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  rootMargin?: string;
  threshold?: number | number[];
  offset?: number;
  scrollBehavior?: ScrollBehavior;
  scrollContainer?: HTMLElement | null;
  dir?: Direction;
  orientation?: Orientation;
}

function ScrollSpy({
  value,
  defaultValue,
  onValueChange,
  rootMargin,
  threshold = 0.1,
  offset = 0,
  scrollBehavior = getDefaultScrollBehavior(),
  scrollContainer = null,
  dir: dirProp,
  orientation = "horizontal",
  render,
  className,
  ...props
}: ScrollSpyProps) {
  const contextDir = useDirection();
  const dir = dirProp ?? contextDir;

  const [store] = React.useState(() =>
    createStore({ value: value ?? defaultValue ?? "" }),
  );

  const isValueControlled = value !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isValueControlled,
      onValueChange: onValueChange ?? NOOP,
    });
  });

  const sectionMapRef = React.useRef(new Map<string, Element>());
  const observerRef = React.useRef<IntersectionObserver | null>(null);
  const isScrollingRef = React.useRef(false);
  const scrollTimeout = useTimeout();
  const frame = useAnimationFrame();

  const onSectionRegister = React.useCallback(
    (id: string, element: SectionElement) => {
      sectionMapRef.current.set(id, element);
      observerRef.current?.observe(element);
    },
    [],
  );

  const onSectionUnregister = React.useCallback((id: string) => {
    const element = sectionMapRef.current.get(id);
    if (element) observerRef.current?.unobserve(element);
    sectionMapRef.current.delete(id);
  }, []);

  const scrollToSection = React.useCallback(
    (sectionId: string) => {
      const section = scrollContainer
        ? scrollContainer.querySelector(`#${CSS.escape(sectionId)}`)
        : document.getElementById(sectionId);

      if (!section) return;

      // Keeps the observer from firing during the programmatic scroll.
      isScrollingRef.current = true;

      if (scrollContainer) {
        const containerRect = scrollContainer.getBoundingClientRect();
        const sectionRect = section.getBoundingClientRect();
        const scrollTop = scrollContainer.scrollTop;
        const offsetPosition =
          sectionRect.top - containerRect.top + scrollTop - offset;

        scrollContainer.scrollTo({
          top: offsetPosition,
          behavior: scrollBehavior,
        });
      } else {
        const sectionPosition = section.getBoundingClientRect().top;
        const offsetPosition = sectionPosition + window.scrollY - offset;

        window.scrollTo({
          top: offsetPosition,
          behavior: scrollBehavior,
        });
      }

      scrollTimeout.start(500, () => {
        isScrollingRef.current = false;
      });
    },
    [scrollContainer, offset, scrollBehavior, scrollTimeout],
  );

  const onScrollToSection = React.useCallback(
    (sectionId: string) => {
      store.setValue(sectionId);
      scrollToSection(sectionId);
    },
    [store, scrollToSection],
  );

  useIsoLayoutEffect(() => {
    if (value === undefined) return;
    const isRequested = store.syncValue(value);
    if (!isRequested) scrollToSection(value);
  }, [value, scrollToSection, store]);

  useIsoLayoutEffect(() => {
    const sectionMap = sectionMapRef.current;

    const observerRootMargin = rootMargin ?? `${-offset}px 0px -70% 0px`;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isScrollingRef.current) return;

        frame.request(() => {
          const intersecting = entries.filter((entry) => entry.isIntersecting);

          if (intersecting.length === 0) return;

          const topmost = intersecting.reduce((prev, curr) => {
            return curr.boundingClientRect.top < prev.boundingClientRect.top
              ? curr
              : prev;
          });

          const id = topmost.target.id;
          if (id && sectionMap.has(id)) {
            store.setValue(id);
          }
        });
      },
      {
        root: scrollContainer,
        rootMargin: observerRootMargin,
        threshold,
      },
    );

    for (const element of sectionMap.values()) {
      observer.observe(element);
    }
    observerRef.current = observer;

    return () => {
      observerRef.current = null;
      observer.disconnect();
      frame.cancel();
    };
  }, [offset, rootMargin, threshold, scrollContainer, store, frame]);

  const contextValue = React.useMemo<ScrollSpyContextValue>(
    () => ({
      dir,
      orientation,
      offset,
      scrollBehavior,
      scrollContainer,
      isScrollingRef,
      onSectionRegister,
      onSectionUnregister,
      onScrollToSection,
    }),
    [
      dir,
      orientation,
      offset,
      scrollBehavior,
      scrollContainer,
      onSectionRegister,
      onSectionUnregister,
      onScrollToSection,
    ],
  );

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        dir,
        className: cn(
          "cn-scroll-spy",
          orientation === "horizontal" ? "flex-row" : "flex-col",
          className,
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "scroll-spy",
      orientation,
    },
  });

  return (
    <StoreContext.Provider value={store}>
      <ScrollSpyContext.Provider value={contextValue}>
        {element}
      </ScrollSpyContext.Provider>
    </StoreContext.Provider>
  );
}

interface ScrollSpyNavProps
  extends React.ComponentProps<"nav">, useRender.ComponentProps<"nav"> {}

function ScrollSpyNav({ render, className, ...props }: ScrollSpyNavProps) {
  const { dir, orientation } = useScrollSpyContext(NAV_NAME);

  return useRender({
    defaultTagName: "nav",
    props: mergeProps<"nav">(
      {
        dir,
        className: cn(
          "cn-scroll-spy-nav",
          orientation === "horizontal" ? "flex-col" : "flex-row",
          className,
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "scroll-spy-nav",
      orientation,
    },
  });
}

interface ScrollSpyLinkProps
  extends React.ComponentProps<"a">, useRender.ComponentProps<"a"> {
  value: string;
}

function ScrollSpyLink({
  value: linkValue,
  render,
  onClick,
  className,
  ...props
}: ScrollSpyLinkProps) {
  const { orientation, onScrollToSection } = useScrollSpyContext(LINK_NAME);
  const store = useStoreContext(LINK_NAME);
  const value = useStore(store, selectors.value);
  const isActive = value === linkValue;

  const onLinkClick = React.useCallback(
    (event: React.MouseEvent<LinkElement>) => {
      event.preventDefault();
      onClick?.(event);
      onScrollToSection(linkValue);
    },
    [linkValue, onClick, onScrollToSection],
  );

  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        href: `#${linkValue}`,
        className: cn("cn-scroll-spy-link", className),
        onClick: onLinkClick,
      },
      props,
    ),
    render,
    state: {
      slot: "scroll-spy-link",
      orientation,
      state: isActive ? "active" : "inactive",
    },
  });
}

interface ScrollSpyViewportProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {}

function ScrollSpyViewport({
  render,
  className,
  ...props
}: ScrollSpyViewportProps) {
  const { dir, orientation } = useScrollSpyContext(VIEWPORT_NAME);

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        dir,
        className: cn("cn-scroll-spy-viewport", className),
      },
      props,
    ),
    render,
    state: {
      slot: "scroll-spy-viewport",
      orientation,
    },
  });
}

interface ScrollSpySectionProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  value: string;
}

function ScrollSpySection({
  render,
  ref,
  value,
  ...props
}: ScrollSpySectionProps) {
  const { orientation, onSectionRegister, onSectionUnregister } =
    useScrollSpyContext(SECTION_NAME);
  const sectionRef = React.useRef<SectionElement>(null);
  const composedRef = useMergedRefs(ref, sectionRef);

  useIsoLayoutEffect(() => {
    const element = sectionRef.current;
    if (!element || !value) return;

    onSectionRegister(value, element);

    return () => {
      onSectionUnregister(value);
    };
  }, [value, onSectionRegister, onSectionUnregister]);

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        id: value,
        ref: composedRef,
      },
      props,
    ),
    render,
    state: {
      slot: "scroll-spy-section",
      orientation,
    },
  });
}

export {
  ScrollSpy,
  ScrollSpyLink,
  ScrollSpyNav,
  type ScrollSpyProps,
  ScrollSpySection,
  ScrollSpyViewport,
};
