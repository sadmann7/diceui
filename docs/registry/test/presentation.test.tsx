import type { PresentationStore } from "@diceui/pptx";

import { useCreatePresentationStore } from "@diceui/pptx";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import * as React from "react";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { PresentationZoomSelect as BaseZoomSelect } from "@/registry/bases/base/components/presentation-zoom-select";
import * as BasePresentation from "@/registry/bases/base/ui/presentation";
import { PresentationZoomSelect as RadixZoomSelect } from "@/registry/bases/radix/components/presentation-zoom-select";
import * as RadixPresentation from "@/registry/bases/radix/ui/presentation";
import { PresentationZoomSelect as UiSdkZoomSelect } from "@/registry/bases/ui-sdk/components/presentation-zoom-select";
import * as UiSdkPresentation from "@/registry/bases/ui-sdk/ui/presentation";

let deck: ArrayBuffer;

beforeAll(async () => {
  const file = await readFile(
    resolve(import.meta.dirname, "../../public/assets/demo.pptx"),
  );
  const bytes = new Uint8Array(file.byteLength);
  bytes.set(file);
  deck = bytes.buffer;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubViewport(width: number) {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: width < 768,
        media: query,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );
}

describe.each([
  ["radix", RadixPresentation, RadixZoomSelect],
  ["base", BasePresentation, BaseZoomSelect],
  ["ui-sdk", UiSdkPresentation, UiSdkZoomSelect],
])(
  "Presentation (%s)",
  (
    _,
    {
      Presentation,
      PresentationContent,
      PresentationProvider,
      PresentationSlide,
      PresentationThumbnailList,
      PresentationViewport,
    },
    PresentationZoomSelect,
  ) => {
    async function renderDeck() {
      let store: PresentationStore | undefined;

      function Deck({
        onStore,
      }: {
        onStore: (store: PresentationStore) => void;
      }) {
        const store = useCreatePresentationStore();
        React.useEffect(() => onStore(store), [onStore, store]);
        return (
          <PresentationProvider store={store}>
            <Presentation>
              <PresentationThumbnailList aria-label="Slides" />
              <PresentationContent>
                <PresentationViewport>
                  <PresentationSlide />
                </PresentationViewport>
              </PresentationContent>
              <PresentationZoomSelect />
            </Presentation>
          </PresentationProvider>
        );
      }

      render(
        <Deck
          onStore={(value) => {
            store = value;
          }}
        />,
      );
      await act(() => store!.load(deck));
      await waitFor(() =>
        expect(
          screen.getAllByRole("option", { hidden: true }).length,
        ).toBeGreaterThan(1),
      );
      return store!;
    }

    function activeIndex(store: PresentationStore) {
      const { presentation, activeSlideId } = store.getState();
      return (
        presentation?.slides.findIndex((slide) => slide.id === activeSlideId) ??
        -1
      );
    }

    test("lists a thumbnail per slide and selects the active one", async () => {
      stubViewport(1280);
      const store = await renderDeck();
      const options = screen.getAllByRole("option");

      expect(options).toHaveLength(
        store.getState().presentation!.slides.length,
      );
      expect(options[0]).toHaveAttribute("aria-selected", "true");
      expect(
        screen.queryByRole("button", { name: "Toggle thumbnails" }),
      ).not.toBeInTheDocument();
    });

    test("navigates when a thumbnail is pressed", async () => {
      stubViewport(1280);
      const store = await renderDeck();

      fireEvent.click(screen.getAllByRole("option")[1]!);

      await waitFor(() => expect(activeIndex(store)).toBe(1));
      expect(screen.getAllByRole("option")[1]).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });

    test("navigates with ArrowDown, End and Home", async () => {
      stubViewport(1280);
      const store = await renderDeck();
      const options = screen.getAllByRole("option");
      const last = options.length - 1;

      act(() => options[0]!.focus());
      fireEvent.keyDown(options[0]!, { key: "ArrowDown" });
      await waitFor(() => expect(activeIndex(store)).toBe(1));
      expect(screen.getAllByRole("option")[1]).toHaveFocus();

      fireEvent.keyDown(document.activeElement!, { key: "End" });
      await waitFor(() => expect(activeIndex(store)).toBe(last));

      fireEvent.keyDown(document.activeElement!, { key: "Home" });
      await waitFor(() => expect(activeIndex(store)).toBe(0));
    });

    test("toggles the thumbnail rail on mobile and closes it on Escape", async () => {
      stubViewport(390);
      await renderDeck();
      const toggle = screen.getByRole("button", { name: "Toggle thumbnails" });
      const list = document.querySelector<HTMLElement>(
        "[data-slot=presentation-thumbnail-list]",
      )!;

      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(toggle).toHaveAttribute("aria-controls", list.id);
      expect(list).toHaveAttribute("inert");

      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(list).not.toHaveAttribute("inert");

      fireEvent.keyDown(document, { key: "Escape" });
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(list).toHaveAttribute("inert");
    });

    test("shows the store's zoom in the zoom select", async () => {
      stubViewport(1280);
      const store = await renderDeck();
      const trigger = screen.getByRole("combobox", { name: "Zoom" });

      act(() => store.setZoom(1.5));
      await waitFor(() => expect(trigger).toHaveTextContent("150%"));

      act(() => store.setAutoFit(true));
      await waitFor(() => expect(trigger).toHaveTextContent(/Fit · \d+%/));
    });
  },
);
