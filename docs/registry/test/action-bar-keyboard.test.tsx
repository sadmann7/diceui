import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { flushSync } from "react-dom";
import { describe, expect, test, vi } from "vitest";

import * as BaseActionBar from "@/registry/bases/base/ui/action-bar";
import * as RadixActionBar from "@/registry/bases/radix/ui/action-bar";
import * as UiSdkActionBar from "@/registry/bases/ui-sdk/ui/action-bar";

describe.each([
  ["radix", RadixActionBar],
  ["base", BaseActionBar],
  ["ui-sdk", UiSdkActionBar],
])(
  "ActionBar (%s) keyboard",
  (_, { ActionBar, ActionBarGroup, ActionBarItem, ActionBarClose }) => {
    function renderActionBar(props?: React.ComponentProps<typeof ActionBar>) {
      const onOpenChange = vi.fn();
      const onSelect = vi.fn((event: Event) => event.preventDefault());
      render(
        <ActionBar open onOpenChange={onOpenChange} {...props}>
          <ActionBarGroup>
            <ActionBarItem onSelect={onSelect}>Copy</ActionBarItem>
            <ActionBarItem disabled>Move</ActionBarItem>
            <ActionBarItem>Delete</ActionBarItem>
          </ActionBarGroup>
          <ActionBarClose>Close</ActionBarClose>
        </ActionBar>,
      );
      return { onOpenChange, onSelect };
    }

    function getButton(name: string) {
      return screen.getByRole("button", { name });
    }

    test("is one tab stop whose arrows skip disabled items and wrap", async () => {
      const user = userEvent.setup();
      renderActionBar();

      await user.tab();
      expect(getButton("Copy")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(getButton("Delete")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(getButton("Copy")).toHaveFocus();
      await user.keyboard("{End}");
      await user.tab();
      expect(getButton("Close")).toHaveFocus();
      await user.tab({ shift: true });
      expect(getButton("Delete")).toHaveFocus();
    });

    test("stops at the ends without loop", async () => {
      const user = userEvent.setup();
      renderActionBar({ loop: false });

      await user.tab();
      await user.keyboard("{ArrowLeft}");

      expect(getButton("Copy")).toHaveFocus();
    });

    test("moves with up and down when vertical", async () => {
      const user = userEvent.setup();
      renderActionBar({ orientation: "vertical" });

      await user.tab();
      await user.keyboard("{ArrowRight}");
      expect(getButton("Copy")).toHaveFocus();
      await user.keyboard("{ArrowDown}");
      expect(getButton("Delete")).toHaveFocus();
    });

    test("closes on Escape when an earlier key listener rerenders the parent", () => {
      const onOpenChange = vi.fn();
      function Page() {
        const [, setCount] = React.useState(0);
        React.useLayoutEffect(() => {
          function onKeyDown() {
            flushSync(() => setCount((count) => count + 1));
          }
          document.addEventListener("keydown", onKeyDown);
          return () => document.removeEventListener("keydown", onKeyDown);
        }, []);
        return <ActionBar open onOpenChange={(open) => onOpenChange(open)} />;
      }
      render(<Page />);

      fireEvent.keyDown(document, { key: "Escape" });

      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    });

    test("stays open when onSelect or onEscapeKeyDown is prevented", async () => {
      const user = userEvent.setup();
      const { onOpenChange, onSelect } = renderActionBar({
        onEscapeKeyDown: (event) => event.preventDefault(),
      });

      await user.click(getButton("Copy"));
      fireEvent.keyDown(document, { key: "Escape" });
      expect(onSelect).toHaveBeenCalledOnce();
      expect(onOpenChange).not.toHaveBeenCalled();

      await user.click(getButton("Delete"));
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    });
  },
);
