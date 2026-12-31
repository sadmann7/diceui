import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import * as BaseSortable from "@/registry/bases/base/ui/sortable";
import * as RadixSortable from "@/registry/bases/radix/ui/sortable";
import * as UiSdkSortable from "@/registry/bases/ui-sdk/ui/sortable";

describe.each([
  ["radix", RadixSortable],
  ["base", BaseSortable],
  ["ui-sdk", UiSdkSortable],
])(
  "SortableOverlay (%s)",
  (_, { Sortable, SortableContent, SortableItem, SortableOverlay }) => {
    test.each([0, 1])("renders the dragged item whose ID is %i", (id) => {
      render(
        <Sortable value={[0, 1]}>
          <SortableContent>
            <SortableItem value={0} asHandle>
              Item 0
            </SortableItem>
            <SortableItem value={1} asHandle>
              Item 1
            </SortableItem>
          </SortableContent>
          <SortableOverlay>
            {({ value }) => <div data-testid="overlay-item">ID {value}</div>}
          </SortableOverlay>
        </Sortable>,
      );

      expect(screen.queryByTestId("overlay-item")).not.toBeInTheDocument();

      const item = screen.getByText(`Item ${id}`);
      act(() => {
        item.focus();
        fireEvent.keyDown(item, { code: "Space", key: " " });
      });

      expect(screen.getByTestId("overlay-item")).toHaveTextContent(`ID ${id}`);
    });
  },
);
