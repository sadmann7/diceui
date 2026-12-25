import "@testing-library/jest-dom/vitest";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as BaseMasonry from "@/registry/bases/base/ui/masonry";
import * as RadixMasonry from "@/registry/bases/radix/ui/masonry";
import * as UiSdkMasonry from "@/registry/bases/ui-sdk/ui/masonry";

const ITEM_COUNT = 8;
const ITEM_HEIGHT = 100;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each([
  ["radix", RadixMasonry],
  ["base", BaseMasonry],
  ["ui-sdk", UiSdkMasonry],
])("Masonry (%s) server HTML", (_, { Masonry, MasonryItem }) => {
  function renderOnServer(defaultWidth?: number) {
    const serverDocument = document;
    vi.stubGlobal("document", undefined);
    vi.stubGlobal("window", undefined);
    const html = renderToString(
      <Masonry
        columnWidth={200}
        gap={0}
        itemHeight={ITEM_HEIGHT}
        defaultWidth={defaultWidth}
      >
        {Array.from({ length: ITEM_COUNT }, (_item, index) => (
          <MasonryItem key={index}>Item {index}</MasonryItem>
        ))}
      </Masonry>,
    );
    vi.unstubAllGlobals();

    const container = serverDocument.createElement("div");
    container.innerHTML = html;
    const viewport = container.querySelector<HTMLElement>(
      "[data-slot=masonry]",
    )?.firstElementChild;
    if (!(viewport instanceof HTMLElement)) {
      throw new Error("Viewport not rendered");
    }
    return viewport;
  }

  test("reserves the height of the columns that fit defaultWidth", () => {
    const viewport = renderOnServer(800);

    expect(viewport.style.height).toBe(
      `${Math.ceil((ITEM_COUNT / 4) * ITEM_HEIGHT)}px`,
    );
  });

  test("reserves the height of one column without defaultWidth", () => {
    const viewport = renderOnServer();

    expect(viewport.style.height).toBe(`${ITEM_COUNT * ITEM_HEIGHT}px`);
  });
});
