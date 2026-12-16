import "@testing-library/jest-dom/vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeAll, describe, expect, test } from "vitest";

import * as BaseFaceted from "@/registry/bases/base/ui/faceted";
import * as RadixFaceted from "@/registry/bases/radix/ui/faceted";
import * as UiSdkFaceted from "@/registry/bases/ui-sdk/ui/faceted";

const items = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.getAnimations ??= () => [];
  HTMLElement.prototype.showPopover ??= function () {};
  HTMLElement.prototype.hidePopover ??= function () {};
});

function press(element: HTMLElement) {
  act(() => {
    fireEvent.pointerDown(element, { button: 0, pointerType: "mouse" });
    fireEvent.mouseDown(element, { button: 0 });
    fireEvent.pointerUp(element, { button: 0, pointerType: "mouse" });
    fireEvent.mouseUp(element, { button: 0 });
    fireEvent.click(element, { button: 0 });
  });
}

describe.each([
  ["radix", RadixFaceted],
  ["base", BaseFaceted],
  ["ui-sdk", UiSdkFaceted],
])("Faceted (%s) focus return", (_, ui) => {
  function Filter({ label }: { label: string }) {
    return (
      <ui.Faceted items={items}>
        <ui.FacetedTrigger aria-label={label}>
          <ui.FacetedValue placeholder={label} />
        </ui.FacetedTrigger>
        <ui.FacetedContent>
          <ui.FacetedInput aria-label={`Search ${label}`} />
          <ui.FacetedList>
            <ui.FacetedGroup>
              {items.map((item) => (
                <ui.FacetedItem key={item.value} value={item.value}>
                  {item.label}
                </ui.FacetedItem>
              ))}
            </ui.FacetedGroup>
          </ui.FacetedList>
        </ui.FacetedContent>
      </ui.Faceted>
    );
  }

  test("returns focus to the trigger pressed last, not the one focused before", async () => {
    render(
      <>
        <Filter label="Status" />
        <Filter label="Priority" />
      </>,
    );

    const status = screen.getByRole("button", { name: "Status" });
    const priority = screen.getByRole("button", { name: "Priority" });
    act(() => status.focus());

    press(priority);
    const search = await waitFor(() => {
      const input = document.querySelector<HTMLInputElement>(
        'input[aria-label="Search Priority"]',
      );
      expect(input).not.toBeNull();
      return input as HTMLInputElement;
    });
    fireEvent.keyDown(search, { key: "Escape" });

    await waitFor(() => expect(search.isConnected).toBe(false));
    await waitFor(() => expect(document.activeElement).toBe(priority));
  });
});
