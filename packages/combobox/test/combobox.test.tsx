import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, test, vi } from "vitest";

import * as Combobox from "../src/index";

class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = ResizeObserver;

global.requestAnimationFrame = (fn) => setTimeout(fn, 0);

Element.prototype.setPointerCapture = vi.fn();
Element.prototype.releasePointerCapture = vi.fn();
Element.prototype.hasPointerCapture = vi.fn();

Element.prototype.scrollIntoView = vi.fn();

function getInputPlaceholder(multiple?: boolean) {
  return multiple ? "Select tricks..." : "Select a trick...";
}

describe("Combobox", () => {
  function renderCombobox<T extends boolean>(
    props: Combobox.ComboboxRootProps<T> & {
      badgeListOrientation?: "horizontal" | "vertical";
    } = {},
  ) {
    const {
      value,
      multiple,
      badgeListOrientation = "horizontal",
      ...comboboxProps
    } = props;

    return render(
      <Combobox.Root value={value} multiple={multiple} {...comboboxProps}>
        <Combobox.Label>Favorite tricks</Combobox.Label>
        <Combobox.Anchor data-testid="anchor">
          {multiple ? (
            <Combobox.BadgeList orientation={badgeListOrientation}>
              {Array.isArray(value) &&
                value.map((value) => (
                  <Combobox.BadgeItem key={value} value={value}>
                    {value}
                    <Combobox.BadgeItemDelete />
                  </Combobox.BadgeItem>
                ))}
            </Combobox.BadgeList>
          ) : null}
          <Combobox.Input placeholder={getInputPlaceholder(multiple)} />
          <Combobox.Trigger data-testid="trigger">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </Combobox.Trigger>
        </Combobox.Anchor>
        <Combobox.Portal data-testid="portal">
          <Combobox.Content data-testid="content">
            <Combobox.Item value="kickflip">Kickflip</Combobox.Item>
            <Combobox.Item value="heelflip">Heelflip</Combobox.Item>
            <Combobox.Item value="fs-540">FS 540</Combobox.Item>
          </Combobox.Content>
        </Combobox.Portal>
      </Combobox.Root>,
    );
  }

  function createRenderCounter() {
    const onRender = vi.fn();

    function Option(props: React.ComponentPropsWithRef<"div">) {
      onRender(props.children);
      return <div {...props} />;
    }

    return { Option, onRender };
  }

  test("only re-renders the old and new highlights while navigating matching options", async () => {
    const { Option, onRender } = createRenderCounter();

    const values = Array.from({ length: 20 }, (_, index) => `trick-${index}`);
    render(
      <Combobox.Root defaultOpen>
        <Combobox.Input />
        <Combobox.Content>
          {values.map((value) => (
            <Combobox.Item key={value} value={value} asChild>
              <Option>{value}</Option>
            </Combobox.Item>
          ))}
        </Combobox.Content>
      </Combobox.Root>,
    );

    const input = screen.getByRole<HTMLInputElement>("combobox");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(values.length);
    onRender.mockClear();

    for (const character of "trick") {
      await act(async () => {
        fireEvent.change(input, { target: { value: input.value + character } });
        await new Promise(requestAnimationFrame);
      });
    }
    expect(input).toHaveValue("trick");
    expect(onRender).not.toHaveBeenCalled();

    for (let index = 0; index < 10; index++) {
      onRender.mockClear();
      fireEvent.keyDown(input, { key: "ArrowDown" });
      const active = options[index]!;
      expect(active).toHaveAttribute("data-highlighted");
      expect(input).toHaveAttribute("aria-activedescendant", active.id);
      expect(onRender.mock.calls.map(([id]) => id)).toEqual(
        values.slice(Math.max(0, index - 1), index + 1),
      );
    }
  });

  test("does not re-render on pointer moves over the highlighted option", () => {
    const { Option, onRender } = createRenderCounter();
    const onPartRender = vi.fn();
    const onPointerMove = vi.fn();

    function InputField(props: React.ComponentPropsWithRef<"input">) {
      onPartRender("input");
      return <input {...props} />;
    }
    function TriggerButton(props: React.ComponentPropsWithRef<"button">) {
      onPartRender("trigger");
      return <button {...props} />;
    }
    function ContentBox(props: React.ComponentPropsWithRef<"div">) {
      onPartRender("content");
      return <div {...props} />;
    }

    render(
      <Combobox.Root defaultOpen>
        <Combobox.Input asChild>
          <InputField />
        </Combobox.Input>
        <Combobox.Trigger asChild>
          <TriggerButton>Toggle</TriggerButton>
        </Combobox.Trigger>
        <Combobox.Content asChild>
          <ContentBox>
            {["kickflip", "heelflip", "fs-540"].map((value) => (
              <Combobox.Item
                key={value}
                value={value}
                asChild
                onPointerMove={onPointerMove}
              >
                <Option>{value}</Option>
              </Combobox.Item>
            ))}
          </ContentBox>
        </Combobox.Content>
      </Combobox.Root>,
    );

    const input = screen.getByRole("combobox");
    const heelflip = screen.getByRole("option", { name: "heelflip" });
    const fs540 = screen.getByRole("option", { name: "fs-540" });
    onRender.mockClear();
    onPartRender.mockClear();

    for (let index = 0; index < 5; index++) {
      fireEvent.pointerMove(heelflip);
    }
    expect(onPointerMove).toHaveBeenCalledTimes(5);
    expect(heelflip).toHaveAttribute("data-highlighted");
    expect(input).toHaveAttribute("aria-activedescendant", heelflip.id);
    expect(onRender.mock.calls).toEqual([["heelflip"]]);
    expect(onPartRender.mock.calls).toEqual([
      ["input"],
      ["trigger"],
      ["content"],
    ]);

    onRender.mockClear();
    onPartRender.mockClear();
    onPointerMove.mockClear();
    for (let index = 0; index < 5; index++) {
      fireEvent.pointerMove(fs540);
    }
    expect(onPointerMove).toHaveBeenCalledTimes(5);
    expect(fs540).toHaveAttribute("data-highlighted");
    expect(heelflip).not.toHaveAttribute("data-highlighted");
    expect(input).toHaveAttribute("aria-activedescendant", fs540.id);
    expect(onRender.mock.calls).toEqual([["heelflip"], ["fs-540"]]);
    expect(onPartRender.mock.calls).toEqual([
      ["input"],
      ["trigger"],
      ["content"],
    ]);
  });

  test("restores aria-activedescendant when a filtered out highlighted option returns and is hovered", async () => {
    const user = userEvent.setup({ delay: null });
    render(
      <Combobox.Root defaultOpen>
        <Combobox.Input />
        <Combobox.Content>
          {["kickflip", "heelflip", "fs-540"].map((value) => (
            <Combobox.Item key={value} value={value}>
              {value}
            </Combobox.Item>
          ))}
        </Combobox.Content>
      </Combobox.Root>,
    );

    const input = screen.getByRole("combobox");
    const heelflip = screen.getByRole("option", { name: "heelflip" });

    fireEvent.pointerMove(heelflip);
    expect(input).toHaveAttribute("aria-activedescendant", heelflip.id);

    await user.type(input, "heelx");
    expect(
      screen.queryByRole("option", { name: "heelflip" }),
    ).not.toBeInTheDocument();

    await user.type(input, "{Backspace}");
    const returnedHeelflip = screen.getByRole("option", { name: "heelflip" });
    fireEvent.pointerMove(returnedHeelflip);

    expect(returnedHeelflip).toHaveAttribute("data-highlighted");
    expect(input).toHaveAttribute("aria-activedescendant", returnedHeelflip.id);
  });

  test("calls the latest onSelect when Enter picks an option highlighted with the pointer", async () => {
    const user = userEvent.setup({ delay: null });
    const onStaleSelect = vi.fn();
    const onSelect = vi.fn();
    const onValueChange = vi.fn();

    function renderOptions(onItemSelect: (value: string) => void) {
      return (
        <Combobox.Root defaultOpen onValueChange={onValueChange}>
          <Combobox.Input />
          <Combobox.Content>
            <Combobox.Item value="kickflip" onSelect={onItemSelect}>
              kickflip
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    const { rerender } = render(renderOptions(onStaleSelect));
    await user.click(screen.getByRole("combobox"));
    fireEvent.pointerMove(screen.getByRole("option"));
    rerender(renderOptions(onSelect));
    await user.keyboard("{Enter}");

    expect(onStaleSelect).not.toHaveBeenCalled();
    expect(onSelect.mock.calls).toEqual([["kickflip"]]);
    expect(onValueChange).toHaveBeenCalledWith("kickflip");
  });

  test.each([false, true])(
    "points the input to a highlighted option that is filtered out and back (controlled input: %s)",
    async (isInputControlled) => {
      const user = userEvent.setup({ delay: null });

      function Tricks() {
        const [inputValue, setInputValue] = React.useState("");
        return (
          <Combobox.Root
            defaultOpen
            inputValue={isInputControlled ? inputValue : undefined}
            onInputValueChange={setInputValue}
          >
            <Combobox.Input />
            <Combobox.Content>
              {["kickflip", "heelflip", "fs-540"].map((value) => (
                <Combobox.Item key={value} value={value}>
                  {value}
                </Combobox.Item>
              ))}
            </Combobox.Content>
          </Combobox.Root>
        );
      }

      render(<Tricks />);
      const input = screen.getByRole("combobox");
      await user.type(input, "f{ArrowDown}{ArrowDown}");
      expect(input).toHaveAttribute(
        "aria-activedescendant",
        screen.getByRole("option", { name: "heelflip" }).id,
      );

      await user.keyboard("s");
      expect(
        screen.queryByRole("option", { name: "heelflip" }),
      ).not.toBeInTheDocument();
      expect(input).not.toHaveAttribute("aria-activedescendant");

      await user.keyboard("{Backspace}");
      const heelflip = screen.getByRole("option", { name: "heelflip" });
      expect(heelflip).toHaveAttribute("data-highlighted");
      expect(input).toHaveAttribute("aria-activedescendant", heelflip.id);

      await user.keyboard("{ArrowDown}");
      expect(input).toHaveAttribute(
        "aria-activedescendant",
        screen.getByRole("option", { name: "fs-540" }).id,
      );
    },
  );

  test("continues from the highlighted option after its options suspend and return", async () => {
    const user = userEvent.setup({ delay: null });
    let resolve = () => {};
    const promise = new Promise<void>((onResolve) => {
      resolve = onResolve;
    });

    function Options({ isSuspended }: { isSuspended: boolean }) {
      if (isSuspended) React.use(promise);

      return ["kickflip", "heelflip", "fs-540"].map((value) => (
        <Combobox.Item key={value} value={value}>
          {value}
        </Combobox.Item>
      ));
    }

    function renderOptions(isSuspended: boolean) {
      return (
        <Combobox.Root defaultOpen manualFiltering>
          <Combobox.Input />
          <Combobox.Content>
            <React.Suspense>
              <Options isSuspended={isSuspended} />
            </React.Suspense>
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    const { rerender } = render(renderOptions(false));
    const input = screen.getByRole("combobox");
    await user.type(input, "{ArrowDown}{ArrowDown}");
    await act(async () => rerender(renderOptions(true)));
    await act(async () => {
      fireEvent.change(input, { target: { value: "f" } });
    });
    expect(input).not.toHaveAttribute("aria-activedescendant");

    await act(async () => resolve());
    const heelflip = screen.getByRole("option", { name: "heelflip" });
    expect(input).toHaveAttribute("aria-activedescendant", heelflip.id);
    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "fs-540" }).id,
    );
  });

  test.each(["pointer", "keyboard"])(
    "follows a highlighted option that changes on its own (%s)",
    async (highlightedWith) => {
      const user = userEvent.setup({ delay: null });
      const onValueChange = vi.fn();
      const trickRef =
        React.createRef<
          React.Dispatch<
            React.SetStateAction<Combobox.ComboboxItemProps | null>
          >
        >();

      function Trick({ ref }: { ref: typeof trickRef }) {
        const [itemProps, setProps] =
          React.useState<Combobox.ComboboxItemProps | null>({
            value: "kickflip",
          });
        React.useImperativeHandle(ref, () => setProps, []);
        return itemProps && <Combobox.Item {...itemProps}>trick</Combobox.Item>;
      }

      render(
        <Combobox.Root defaultOpen multiple onValueChange={onValueChange}>
          <Combobox.Input />
          <Combobox.Content>
            <Trick ref={trickRef} />
          </Combobox.Content>
        </Combobox.Root>,
      );

      const input = screen.getByRole("combobox");
      const option = screen.getByRole("option");
      await user.click(input);
      if (highlightedWith === "pointer") fireEvent.pointerMove(option);
      else await user.keyboard("{ArrowDown}");
      expect(input).toHaveAttribute("aria-activedescendant", option.id);

      act(() => trickRef.current?.({ value: "heelflip" }));
      expect(option).toHaveAttribute("data-highlighted");
      await user.keyboard("{Enter}");
      expect(onValueChange.mock.calls).toEqual([[["heelflip"]]]);

      act(() => trickRef.current?.({ value: "heelflip", disabled: true }));
      expect(option).not.toHaveAttribute("data-highlighted");
      expect(input).not.toHaveAttribute("aria-activedescendant");
      await user.keyboard("{Enter}");
      expect(onValueChange).toHaveBeenCalledTimes(1);

      await user.keyboard("{ArrowDown}");
      act(() => trickRef.current?.({ value: "heelflip" }));
      const enabledOption = screen.getByRole("option");
      fireEvent.pointerMove(enabledOption);
      expect(input).toHaveAttribute("aria-activedescendant", enabledOption.id);
      act(() => trickRef.current?.(null));
      expect(input).not.toHaveAttribute("aria-activedescendant");
    },
  );

  test("only updates changed selections in a mounted controlled list", () => {
    const { Option, onRender } = createRenderCounter();
    const onValueChange = vi.fn();

    const content = (
      <Combobox.Content forceMount>
        {["kickflip", "heelflip", "tre"].map((value) => (
          <Combobox.Item key={value} value={value} asChild>
            <Option>{value}</Option>
          </Combobox.Item>
        ))}
      </Combobox.Content>
    );
    function list(open: boolean, value: string[]) {
      return (
        <Combobox.Root
          multiple
          open={open}
          value={value}
          onValueChange={onValueChange}
        >
          <Combobox.Input />
          {content}
        </Combobox.Root>
      );
    }

    const { rerender } = render(list(false, ["kickflip"]));
    onRender.mockClear();
    rerender(list(true, ["kickflip"]));
    expect(onRender).not.toHaveBeenCalled();
    rerender(list(true, ["heelflip"]));
    expect(onRender.mock.calls).toEqual([["kickflip"], ["heelflip"]]);
    expect(screen.getByText("heelflip")).toHaveAttribute(
      "aria-selected",
      "true",
    );

    fireEvent.click(screen.getByText("tre"));
    expect(onValueChange).toHaveBeenCalledWith(["heelflip", "tre"]);
  });

  test.each([true, false])(
    "replaces an empty manual search with selectable results (explicit visibility: %s)",
    async (isExplicit) => {
      const onValueChange = vi.fn();

      function results(hasMatch: boolean) {
        return (
          <Combobox.Root
            defaultOpen
            manualFiltering
            onValueChange={onValueChange}
          >
            <Combobox.Input />
            <Combobox.Content>
              <Combobox.Empty keepVisible={isExplicit ? !hasMatch : undefined}>
                No tricks
              </Combobox.Empty>
              {hasMatch && (
                <Combobox.Item value="mctwist" label="McTwist">
                  McTwist
                </Combobox.Item>
              )}
            </Combobox.Content>
          </Combobox.Root>
        );
      }

      const { rerender } = render(results(false));
      const input = screen.getByRole("combobox");
      fireEvent.change(input, { target: { value: "M123" } });
      await waitFor(() => expect(input).toHaveValue("M123"));
      expect(screen.getByRole("status")).toBeInTheDocument();

      fireEvent.change(input, { target: { value: "M" } });
      await waitFor(() => expect(input).toHaveValue("M"));
      rerender(results(true));

      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onValueChange).toHaveBeenCalledWith("mctwist");
    },
  );

  test("handles controlled state", async () => {
    const onOpenChange = vi.fn();
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();

    renderCombobox({
      defaultValue: "kickflip",
      onOpenChange,
      onValueChange,
      onInputValueChange,
    });

    const trigger = screen.getByTestId("trigger");
    const input = screen.getByPlaceholderText(getInputPlaceholder());

    expect(input).toHaveValue("kickflip");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await waitFor(() => {
      fireEvent.click(trigger);
    });

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
    expect(kickflipOption).toHaveAttribute("aria-selected", "true");

    const heelflipOption = screen.getByRole("option", { name: "Heelflip" });
    await waitFor(() => {
      fireEvent.click(heelflipOption);
    });
    expect(onValueChange).toHaveBeenCalledWith("heelflip");
    expect(onOpenChange).toHaveBeenCalledWith(false);

    fireEvent.change(input, { target: { value: "fs" } });
    await waitFor(() => {
      expect(onInputValueChange).toHaveBeenCalledWith("fs");
    });
    const fs540Option = screen.getByRole("option", { name: "FS 540" });
    expect(fs540Option).toBeInTheDocument();
    expect(kickflipOption).not.toBeInTheDocument();
    expect(heelflipOption).not.toBeInTheDocument();

    fireEvent.keyDown(input, { key: "ArrowDown" });
    await waitFor(() => {
      expect(fs540Option).toHaveAttribute("data-highlighted", "");
      expect(input).toHaveAttribute("aria-activedescendant", fs540Option.id);
    });

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith("fs-540");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("handles keyboard navigation", async () => {
    const onOpenChange = vi.fn();
    const onValueChange = vi.fn();

    renderCombobox({
      onOpenChange,
      onValueChange,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder());
    const trigger = screen.getByTestId("trigger");

    fireEvent.click(trigger);
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });

    fireEvent.focus(input);
    await waitFor(() => {
      expect(input).toHaveFocus();
    });

    fireEvent.keyDown(input, { key: "ArrowDown" });
    await waitFor(() => {
      const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
      expect(kickflipOption).toHaveAttribute("data-highlighted", "");
      expect(input).toHaveAttribute("aria-activedescendant", kickflipOption.id);
    });

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith("kickflip");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("handles multiple selection", async () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();

    renderCombobox({
      onValueChange,
      onOpenChange,
      value: ["kickflip"],
      multiple: true,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder(true));
    const trigger = screen.getByTestId("trigger");

    fireEvent.click(trigger);
    await waitFor(() => {
      expect(screen.getByTestId("content")).toBeInTheDocument();
    });

    const heelflipOption = screen.getByRole("option", { name: "Heelflip" });
    await waitFor(() => {
      fireEvent.click(heelflipOption);
    });

    expect(onValueChange).toHaveBeenCalledWith(["kickflip", "heelflip"]);
    expect(input).toHaveValue("");

    fireEvent.keyDown(input, { key: "ArrowLeft" });
    await waitFor(() => {
      expect(screen.getByRole("option", { name: "kickflip" })).toHaveAttribute(
        "data-highlighted",
        "",
      );
    });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      expect(onValueChange).toHaveBeenLastCalledWith([]);
    });
  });

  test("handles badge keyboard navigation", async () => {
    const onValueChange = vi.fn();

    renderCombobox({
      value: ["kickflip", "heelflip"],
      onValueChange,
      multiple: true,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder(true));

    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowLeft" });

    const lastBadge = screen
      .getByText("heelflip")
      .closest("[data-highlighted]");
    expect(lastBadge).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith(["kickflip"]);
  });

  test.each([false, true])(
    "keeps every edit before the next frame (multiple: %s)",
    async (multiple) => {
      const user = userEvent.setup({ delay: null });
      const onInputValueChange = vi.fn();
      renderCombobox({ multiple, onInputValueChange });
      const input = screen.getByRole("combobox");

      await user.type(input, "he");

      expect(input).toHaveValue("he");
      expect(onInputValueChange.mock.calls).toEqual([["h"], ["he"]]);
    },
  );

  test.each([false, true])(
    "ignores a filtered-out highlight on Enter before the next frame (multiple: %s)",
    async (multiple) => {
      const user = userEvent.setup({ delay: null });
      const onValueChange = vi.fn();
      renderCombobox({ multiple, defaultOpen: true, onValueChange });
      const input = screen.getByRole("combobox");

      await user.type(input, "{ArrowDown}");
      expect(screen.getByText("Kickflip")).toHaveAttribute("data-highlighted");

      await user.keyboard("z{Enter}");
      expect(onValueChange).not.toHaveBeenCalled();
    },
  );

  test("keeps the caret between edits before the next frame", async () => {
    const user = userEvent.setup({ delay: null });
    renderCombobox({ defaultValue: "kickflip" });
    const input = screen.getByRole("combobox");

    await user.type(input, "ab", {
      initialSelectionStart: 2,
      initialSelectionEnd: 2,
    });

    expect(input).toHaveValue("kiabckflip");
  });

  test("navigates the new results before the next frame", async () => {
    const user = userEvent.setup({ delay: null });
    const onValueChange = vi.fn();
    renderCombobox({ onValueChange });

    await user.type(screen.getByRole("combobox"), "h{ArrowDown}{Enter}");

    expect(onValueChange).toHaveBeenCalledWith("heelflip");
  });

  test("only scrolls the last option highlighted before the next frame", async () => {
    const user = userEvent.setup({ delay: null });
    const onScroll = vi.mocked(Element.prototype.scrollIntoView).mockClear();
    renderCombobox();
    const input = screen.getByRole("combobox");

    await user.type(input, "{ArrowDown}{ArrowDown}");
    const second = screen.getByText("Heelflip");
    expect(second).toHaveAttribute("data-highlighted");
    await new Promise(requestAnimationFrame);
    expect(onScroll.mock.contexts).toEqual([second]);
  });

  test("accepts Enter after ArrowDown opens the list before the next frame", async () => {
    const user = userEvent.setup({ delay: null });
    const onValueChange = vi.fn();
    renderCombobox({ onValueChange });

    await user.type(screen.getByRole("combobox"), "{ArrowDown}{Enter}");

    expect(onValueChange).toHaveBeenCalledWith("kickflip");
  });

  test("moves from the open list to the previous badge before the next frame", async () => {
    const user = userEvent.setup({ delay: null });
    const onValueChange = vi.fn();
    renderCombobox({
      multiple: true,
      defaultOpen: true,
      value: ["kickflip", "heelflip"],
      onValueChange,
    });

    await user.type(
      screen.getByRole("combobox"),
      "{ArrowLeft}{ArrowLeft}{Backspace}",
    );

    expect(onValueChange).toHaveBeenCalledWith(["heelflip"]);
  });

  test("handles default filtering", () => {
    renderCombobox();
    const input = screen.getByPlaceholderText(getInputPlaceholder());

    fireEvent.change(input, { target: { value: "flp" } });

    const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
    const heelflipOption = screen.getByRole("option", { name: "Heelflip" });
    expect(screen.queryByRole("option", { name: "FS 540" })).toBeNull();

    fireEvent.change(input, { target: { value: "Kickflip" } });
    expect(kickflipOption).toBeInTheDocument();
    expect(heelflipOption).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "FS 540" })).toBeNull();
  });

  test("handles exact match filtering", async () => {
    renderCombobox({
      exactMatch: true,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder());
    const trigger = screen.getByTestId("trigger");

    fireEvent.click(trigger);

    const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
    const heelflipOption = screen.getByRole("option", { name: "Heelflip" });
    const fs540Option = screen.getByRole("option", { name: "FS 540" });

    fireEvent.change(input, { target: { value: "Kickflip" } });
    await waitFor(() => {
      expect(kickflipOption).toBeInTheDocument();
      expect(heelflipOption).not.toBeInTheDocument();
      expect(fs540Option).not.toBeInTheDocument();
    });

    fireEvent.change(input, { target: { value: "kick" } });
    await waitFor(() => {
      expect(kickflipOption).toBeInTheDocument();
      expect(heelflipOption).not.toBeInTheDocument();
      expect(fs540Option).not.toBeInTheDocument();
    });
  });

  test("handles custom filtering", async () => {
    const customFilter = (options: string[], term: string) =>
      options.filter((option) =>
        option.toLowerCase().includes(term.toLowerCase()),
      );

    renderCombobox({
      onFilter: customFilter,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder());

    fireEvent.change(input, { target: { value: "FLIP" } });

    await waitFor(() => {
      expect(screen.getByText("Kickflip")).toBeInTheDocument();
      expect(screen.getByText("Heelflip")).toBeInTheDocument();
      expect(screen.queryByText("FS 540")).not.toBeInTheDocument();
    });
  });

  test("handles open on focus", async () => {
    renderCombobox({
      openOnFocus: true,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder());

    fireEvent.focus(input);
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });
  });

  test("handles preserve input on blur", async () => {
    renderCombobox({
      preserveInputOnBlur: true,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder());

    fireEvent.change(input, { target: { value: "test" } });
    await waitFor(() => {
      expect(input).toHaveValue("test");
    });
    fireEvent.blur(input);
    await waitFor(() => {
      expect(input).toHaveValue("test");
    });
  });

  test("renders without crashing", () => {
    renderCombobox();
    expect(screen.getByText("Favorite tricks")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(getInputPlaceholder()),
    ).toBeInTheDocument();
  });

  test("handles disabled state", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    renderCombobox({ disabled: true, onValueChange });

    const input = screen.getByPlaceholderText(getInputPlaceholder());
    expect(input).toBeDisabled();

    await user.click(input);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("shows the default item's text before opening and after blur", async () => {
    const user = userEvent.setup();
    const onInputValueChange = vi.fn();
    render(
      <Combobox.Root
        defaultValue="tre-flip"
        onInputValueChange={onInputValueChange}
      >
        <Combobox.Input />
        <Combobox.Portal>
          <Combobox.Content>
            <Combobox.Item value="tre-flip">
              <Combobox.ItemText>Tre Flip</Combobox.ItemText>
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Portal>
      </Combobox.Root>,
    );

    const input = screen.getByRole("combobox");
    expect(input).toHaveValue("Tre Flip");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await user.click(input);
    await user.tab();
    expect(input).toHaveValue("Tre Flip");
    expect(onInputValueChange).not.toHaveBeenCalled();
  });

  test("shows a controlled item's text before opening and after blur", async () => {
    const user = userEvent.setup();
    const onInputValueChange = vi.fn();
    render(
      <Combobox.Root value="tre-flip" onInputValueChange={onInputValueChange}>
        <Combobox.Input />
        <Combobox.Portal>
          <Combobox.Content>
            <Combobox.Item value="tre-flip">
              <Combobox.ItemText>Tre Flip</Combobox.ItemText>
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Portal>
      </Combobox.Root>,
    );

    const input = screen.getByRole("combobox");
    expect(input).toHaveValue("Tre Flip");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await user.click(input);
    await user.tab();
    expect(input).toHaveValue("Tre Flip");
    expect(onInputValueChange).not.toHaveBeenCalled();
  });

  test("drops a controlled item's text when the parent changes the value", async () => {
    function getCombobox(value: string) {
      return (
        <Combobox.Root value={value}>
          <Combobox.Input />
          <Combobox.Trigger data-testid="trigger" />
          <Combobox.Content>
            <Combobox.Item value="tre-flip">
              <Combobox.ItemText>Tre Flip</Combobox.ItemText>
            </Combobox.Item>
            <Combobox.Item value="kickflip">
              <Combobox.ItemText>Kickflip</Combobox.ItemText>
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    const { rerender } = render(getCombobox("tre-flip"));
    const input = screen.getByRole("combobox");
    expect(input).toHaveValue("Tre Flip");

    rerender(getCombobox(""));
    expect(input).toHaveValue("");

    rerender(getCombobox("kickflip"));
    expect(input).toHaveValue("Kickflip");
  });

  test.each(["", "tre-flip"])(
    "shows the label of a value the parent sets after starting with %j",
    (initialValue) => {
      const onInputValueChange = vi.fn();
      function getCombobox(value: string) {
        return (
          <Combobox.Root value={value} onInputValueChange={onInputValueChange}>
            <Combobox.Input />
            <Combobox.Portal>
              <Combobox.Content>
                <Combobox.Item value="tre-flip">
                  <Combobox.ItemText>Tre Flip</Combobox.ItemText>
                </Combobox.Item>
                <Combobox.Item value="kickflip">
                  <Combobox.ItemText>Kickflip</Combobox.ItemText>
                </Combobox.Item>
              </Combobox.Content>
            </Combobox.Portal>
          </Combobox.Root>
        );
      }

      const { rerender } = render(getCombobox(initialValue));
      rerender(getCombobox("kickflip"));

      expect(screen.getByRole("combobox")).toHaveValue("Kickflip");
      expect(screen.queryByText("Kickflip")).not.toBeInTheDocument();
      expect(onInputValueChange).not.toHaveBeenCalled();
    },
  );

  test("replaces the text of a picked item when the parent sets another value", async () => {
    const user = userEvent.setup();
    function ControlledCombobox() {
      const [value, setValue] = React.useState("tre-flip");
      return (
        <>
          <Combobox.Root value={value} onValueChange={setValue}>
            <Combobox.Input />
            <Combobox.Trigger data-testid="trigger" />
            <Combobox.Content>
              <Combobox.Item value="tre-flip">
                <Combobox.ItemText>Tre Flip</Combobox.ItemText>
              </Combobox.Item>
              <Combobox.Item value="kickflip">
                <Combobox.ItemText>Kickflip</Combobox.ItemText>
              </Combobox.Item>
            </Combobox.Content>
          </Combobox.Root>
          <button onClick={() => setValue("tre-flip")}>Reset</button>
          <button onClick={() => setValue("")}>Clear</button>
        </>
      );
    }

    render(<ControlledCombobox />);
    const input = screen.getByRole("combobox");

    await user.click(screen.getByTestId("trigger"));
    await user.click(await screen.findByRole("option", { name: "Kickflip" }));
    expect(input).toHaveValue("Kickflip");

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(input).toHaveValue("Tre Flip");

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(input).toHaveValue("");
  });

  test("keeps typed text when the parent clears the value while typing", async () => {
    const user = userEvent.setup();
    function ControlledCombobox() {
      const [value, setValue] = React.useState("tre-flip");
      return (
        <Combobox.Root
          value={value}
          onValueChange={setValue}
          onInputValueChange={() => setValue("")}
        >
          <Combobox.Input />
          <Combobox.Content>
            <Combobox.Item value="tre-flip">
              <Combobox.ItemText>Tre Flip</Combobox.ItemText>
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    render(<ControlledCombobox />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.keyboard("{Backspace}");

    expect(input).toHaveValue("Tre Fli");
  });

  test("keeps typed text that the parent uses as the value", async () => {
    const user = userEvent.setup();
    function ControlledCombobox() {
      const [value, setValue] = React.useState("");
      return (
        <Combobox.Root
          value={value}
          onValueChange={setValue}
          onInputValueChange={setValue}
        >
          <Combobox.Input />
          <Combobox.Content>
            <Combobox.Item value="tre-flip">
              <Combobox.ItemText>Tre Flip</Combobox.ItemText>
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    render(<ControlledCombobox />);
    const input = screen.getByRole("combobox");
    await user.type(input, "Tre");

    expect(input).toHaveValue("Tre");
  });

  test.each([false, true])(
    "skips unchanged options while typing (controlled input: %s)",
    async (isControlled) => {
      const user = userEvent.setup();
      const onRender = vi.fn();
      const ItemContent = Object.assign(
        React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
          (props, ref) => {
            onRender();
            return <div {...props} ref={ref} />;
          },
        ),
        { displayName: "ItemContent" },
      );
      const content = (
        <Combobox.Content>
          <Combobox.Item value="kickflip" asChild>
            <ItemContent>Kickflip</ItemContent>
          </Combobox.Item>
        </Combobox.Content>
      );
      function TestCombobox() {
        const [text, setText] = React.useState("");
        return (
          <Combobox.Root
            inputValue={isControlled ? text : undefined}
            onInputValueChange={setText}
          >
            <Combobox.Input />
            {content}
          </Combobox.Root>
        );
      }

      render(<TestCombobox />);
      await user.type(screen.getByRole("combobox"), "ki");
      onRender.mockClear();
      await user.keyboard("c");

      expect(screen.getByRole("combobox")).toHaveValue("kic");
      expect(screen.getByRole("option")).toBeInTheDocument();
      expect(onRender).not.toHaveBeenCalled();
    },
  );

  test("keeps typed text when the parent derives the value from it", async () => {
    const user = userEvent.setup();
    function ControlledCombobox() {
      const [value, setValue] = React.useState("");
      return (
        <Combobox.Root
          value={value}
          onValueChange={setValue}
          onInputValueChange={(text) => setValue(text.toLowerCase())}
        >
          <Combobox.Input />
          <Combobox.Content>
            <Combobox.Item value="java">
              <Combobox.ItemText>Java (JVM)</Combobox.ItemText>
            </Combobox.Item>
            <Combobox.Item value="javascript">
              <Combobox.ItemText>JavaScript</Combobox.ItemText>
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    render(<ControlledCombobox />);
    const input = screen.getByRole("combobox");
    await user.type(input, "JavaScript");

    expect(input).toHaveValue("JavaScript");
  });

  test.each([
    ["ungrouped", React.Fragment],
    ["grouped", Combobox.Group],
  ])(
    "shows the label the parent sets while typing once focus leaves (%s)",
    async (_, Group) => {
      const user = userEvent.setup();
      function ControlledCombobox() {
        const [value, setValue] = React.useState("tre-flip");
        return (
          <>
            <Combobox.Root value={value} onValueChange={setValue}>
              <Combobox.Input />
              <Combobox.Content>
                <Group>
                  <Combobox.Item value="tre-flip">
                    <Combobox.ItemText>Tre Flip</Combobox.ItemText>
                  </Combobox.Item>
                </Group>
                <Group>
                  <Combobox.Item value="kickflip">
                    <Combobox.ItemText>Kickflip</Combobox.ItemText>
                  </Combobox.Item>
                </Group>
              </Combobox.Content>
            </Combobox.Root>
            <button type="button" onClick={() => setValue("kickflip")}>
              Set
            </button>
          </>
        );
      }

      render(<ControlledCombobox />);
      const input = screen.getByRole("combobox");
      await user.click(input);
      await user.keyboard("{Backspace}");
      act(() => screen.getByText("Set").click());

      expect(input).toHaveValue("Tre Fli");

      await user.click(document.body);

      expect(input).toHaveValue("Kickflip");
    },
  );

  test("keeps typed text when typing clears the controlled value", async () => {
    const user = userEvent.setup();
    function ControlledCombobox() {
      const [value, setValue] = React.useState("tre-flip");
      return (
        <Combobox.Root value={value} onValueChange={setValue}>
          <Combobox.Input />
          <Combobox.Content>
            <Combobox.Item value="tre-flip">
              <Combobox.ItemText>Tre Flip</Combobox.ItemText>
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    render(<ControlledCombobox />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    fireEvent.change(input, { target: { value: " " } });

    await waitFor(() => expect(input).toHaveValue(" "));
  });

  test.each([
    ["mounted while closed", { forceMount: true, open: false }],
    ["open", { forceMount: false, open: true }],
  ])(
    "follows a controlled value the parent changes with the list %s",
    async (_, props) => {
      function getCombobox(value: string) {
        return (
          <Combobox.Root value={value} open={props.open}>
            <Combobox.Input />
            <Combobox.Content forceMount={props.forceMount}>
              <Combobox.Item value="tre-flip">
                <Combobox.ItemText>Tre Flip</Combobox.ItemText>
              </Combobox.Item>
              <Combobox.Item value="kickflip">
                <Combobox.ItemText>Kickflip</Combobox.ItemText>
              </Combobox.Item>
              <Combobox.Item value="ollie">
                <Combobox.ItemText>Ollie</Combobox.ItemText>
              </Combobox.Item>
            </Combobox.Content>
          </Combobox.Root>
        );
      }

      const { rerender } = render(getCombobox("tre-flip"));
      const input = screen.getByRole("combobox");
      await waitFor(() => expect(input).toHaveValue("Tre Flip"));

      rerender(getCombobox("kickflip"));
      await waitFor(() => expect(input).toHaveValue("Kickflip"));

      rerender(getCombobox("ollie"));
      await waitFor(() => expect(input).toHaveValue("Ollie"));
    },
  );

  test("keeps the picked text while the parent applies the value late", async () => {
    const user = userEvent.setup();
    function getCombobox(value: string) {
      return (
        <Combobox.Root value={value}>
          <Combobox.Input />
          <Combobox.Trigger data-testid="trigger" />
          <Combobox.Content>
            <Combobox.Item value="tre-flip">
              <Combobox.ItemText>Tre Flip</Combobox.ItemText>
            </Combobox.Item>
            <Combobox.Item value="kickflip">
              <Combobox.ItemText>Kickflip</Combobox.ItemText>
            </Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    const { rerender } = render(getCombobox("tre-flip"));
    const input = screen.getByRole("combobox");

    await user.click(screen.getByTestId("trigger"));
    await user.click(await screen.findByRole("option", { name: "Kickflip" }));
    await user.tab();
    expect(input).toHaveValue("Kickflip");

    rerender(getCombobox("kickflip"));
    expect(input).toHaveValue("Kickflip");
  });

  test.each([
    ["controlled", { value: "tre-flip" }, ""],
    ["default", { defaultValue: "tre-flip" }, "tre-flip"],
  ])("shows a %s value's text once its item loads", (_, props, fallback) => {
    function getCombobox(hasItems: boolean) {
      return (
        <Combobox.Root {...props}>
          <Combobox.Input />
          <Combobox.Content>
            {hasItems && (
              <Combobox.Item value="tre-flip">
                <Combobox.ItemText>Tre Flip</Combobox.ItemText>
              </Combobox.Item>
            )}
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    const { rerender } = render(getCombobox(false));
    const input = screen.getByRole("combobox");
    expect(input).toHaveValue(fallback);

    rerender(getCombobox(true));
    expect(input).toHaveValue("Tre Flip");
    expect(screen.queryByText("Tre Flip")).not.toBeInTheDocument();
  });

  test.each([
    ["kickflip", "Kickflip"],
    ["removed", ""],
  ])("loads options inside the list once for %s", async (value, text) => {
    const onLoad = vi.fn();

    function Options({ onLoaded }: { onLoaded: (count: number) => void }) {
      const [items, setItems] = React.useState<string[]>([]);

      React.useEffect(() => {
        onLoad();
        void Promise.resolve().then(() => {
          setItems(["Kickflip", "Heelflip"]);
          onLoaded(2);
        });
      }, [onLoaded]);

      return items.map((item) => (
        <Combobox.Item key={item} value={item.toLowerCase()} label={item} />
      ));
    }

    function LoadingCombobox() {
      const [count, setCount] = React.useState(0);
      return (
        <Combobox.Root value={value}>
          <Combobox.Label>{count} tricks</Combobox.Label>
          <Combobox.Input />
          <Combobox.Content>
            <Options onLoaded={setCount} />
          </Combobox.Content>
        </Combobox.Root>
      );
    }

    render(<LoadingCombobox />);

    expect(await screen.findByText("2 tricks")).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveValue(text);
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  test("uses an explicit item label and restores it after editing", async () => {
    const user = userEvent.setup();
    render(
      <Combobox.Root defaultValue="tre-flip">
        <Combobox.Input />
        <Combobox.Content>
          <Combobox.Item value="tre-flip" label="Tre Flip">
            <Combobox.ItemText>360° Flip</Combobox.ItemText>
          </Combobox.Item>
        </Combobox.Content>
      </Combobox.Root>,
    );

    const input = screen.getByRole("combobox");
    expect(input).toHaveValue("Tre Flip");
    fireEvent.change(input, { target: { value: "other" } });
    await waitFor(() => expect(input).toHaveValue("other"));
    await user.click(input);
    await user.tab();
    expect(input).toHaveValue("Tre Flip");
  });

  test("keeps the options hidden while no item matches the value", () => {
    renderCombobox({ defaultValue: "unknown" });
    expect(screen.getByRole("combobox")).toHaveValue("unknown");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  test("gives a controlled value precedence over a default", () => {
    renderCombobox({ value: "", defaultValue: "kickflip" });
    expect(screen.getByRole("combobox")).toHaveValue("");
  });

  test("handles read only state", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    renderCombobox({
      readOnly: true,
      defaultValue: "kickflip",
      onValueChange,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder());
    expect(input).toHaveAttribute("readonly");

    await user.type(input, "new value");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("allows a portaled list to scroll past a dialog's document scroll lock", () => {
    const onWheel = vi.fn();
    const onTouchMove = vi.fn();
    render(
      <div role="dialog" style={{ overflowY: "auto" }}>
        <Combobox.Root defaultOpen>
          <Combobox.Input />
          <Combobox.Portal>
            <Combobox.Content onWheel={onWheel} onTouchMove={onTouchMove} />
          </Combobox.Portal>
        </Combobox.Root>
      </div>,
    );

    const list = screen.getByRole("listbox");
    expect(screen.getByRole("dialog")).not.toContainElement(list);
    Object.defineProperty(list, "scrollHeight", { value: 500 });
    const onScrollLock = (event: Event) => event.preventDefault();
    document.addEventListener("wheel", onScrollLock, { passive: false });
    document.addEventListener("touchmove", onScrollLock, { passive: false });
    try {
      expect(fireEvent.wheel(list, { deltaY: 40 })).toBe(true);
      expect(fireEvent.touchMove(list)).toBe(true);
      expect(onWheel).toHaveBeenCalledOnce();
      expect(onTouchMove).toHaveBeenCalledOnce();
      expect(fireEvent.wheel(document.body)).toBe(false);
    } finally {
      document.removeEventListener("wheel", onScrollLock);
      document.removeEventListener("touchmove", onScrollLock);
    }
  });

  test("supports RTL direction", async () => {
    renderCombobox({ dir: "rtl" });
    const input = screen.getByPlaceholderText(getInputPlaceholder());
    const anchor = input.closest("div[dir]");
    const trigger = screen.getByTestId("trigger");

    fireEvent.click(trigger);
    const content = screen.getByRole("listbox");

    await waitFor(() => {
      expect(content).toBeInTheDocument();
    });

    expect(anchor).toHaveAttribute("dir", "rtl");
    expect(input).toHaveAttribute("dir", "rtl");
    expect(trigger).toHaveAttribute("dir", "rtl");
    expect(content).toHaveAttribute("dir", "rtl");
  });

  test("handles autoHighlight", async () => {
    renderCombobox({ autoHighlight: true });
    const input = screen.getByPlaceholderText(getInputPlaceholder());
    const trigger = screen.getByTestId("trigger");

    fireEvent.click(trigger);

    await waitFor(() => {
      const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
      expect(kickflipOption).toHaveAttribute("data-highlighted", "");
      expect(input).toHaveAttribute("aria-activedescendant", kickflipOption.id);
    });

    fireEvent.change(input, { target: { value: "heel" } });
    await waitFor(() => {
      const heelflipOption = screen.getByRole("option", { name: "Heelflip" });
      expect(heelflipOption).toHaveAttribute("data-highlighted", "");
      expect(input).toHaveAttribute("aria-activedescendant", heelflipOption.id);
    });
  });

  test("keeps options visible when the controlled input rejects an edit", async () => {
    renderCombobox({ defaultOpen: true, inputValue: "" });
    const input = screen.getByRole("combobox");
    await act(async () => {
      fireEvent.change(input, { target: { value: "zzz" } });
      await new Promise(requestAnimationFrame);
    });
    expect(input).toHaveValue("");
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  test("auto-highlights an option as soon as it matches again", async () => {
    renderCombobox({ autoHighlight: true, defaultOpen: true });
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "heel" } });
    await waitFor(() => expect(screen.queryByText("Kickflip")).toBeNull());

    fireEvent.change(input, { target: { value: "kick" } });
    const option = await screen.findByText("Kickflip");
    await waitFor(() => {
      expect(option).toHaveAttribute("data-highlighted");
      expect(input).toHaveAttribute("aria-activedescendant", option.id);
    });
  });

  test("auto-highlights the first restored option after multiple selection", async () => {
    renderCombobox({ autoHighlight: true, defaultOpen: true, multiple: true });
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "heel" } });
    await waitFor(() => {
      expect(screen.getByText("Heelflip")).toHaveAttribute("data-highlighted");
    });

    fireEvent.keyDown(input, { key: "Enter" });
    const option = await screen.findByText("Kickflip");
    expect(option).toHaveAttribute("data-highlighted");
    expect(input).toHaveAttribute("aria-activedescendant", option.id);
  });

  test("handles badge list orientation", async () => {
    renderCombobox({
      value: ["kickflip", "heelflip"],
      multiple: true,
    });

    const horizontalBadgeList = screen.getByRole("listbox");
    expect(horizontalBadgeList).toHaveAttribute(
      "data-orientation",
      "horizontal",
    );
    expect(horizontalBadgeList).toHaveAttribute(
      "aria-orientation",
      "horizontal",
    );

    cleanup();
    renderCombobox({
      value: ["kickflip", "heelflip"],
      multiple: true,
      badgeListOrientation: "vertical",
    });

    const verticalBadgeList = screen.getByRole("listbox");
    expect(verticalBadgeList).toHaveAttribute("data-orientation", "vertical");
    expect(verticalBadgeList).toHaveAttribute("aria-orientation", "vertical");
  });

  test("handles badge item highlighting", async () => {
    renderCombobox({
      value: ["kickflip", "heelflip"],
      multiple: true,
    });

    const badges = screen.getAllByRole("option");

    const firstBadge = badges[0];
    if (firstBadge) {
      fireEvent.focus(firstBadge);
      await waitFor(() => {
        expect(firstBadge).toHaveAttribute("data-highlighted", "");
        expect(firstBadge).toHaveAttribute("aria-selected", "true");
      });
    }

    const secondBadge = badges[1];
    if (secondBadge) {
      fireEvent.focus(secondBadge);
      await waitFor(() => {
        expect(secondBadge).toHaveAttribute("data-highlighted", "");
        expect(secondBadge).toHaveAttribute("aria-selected", "true");
        expect(firstBadge).not.toHaveAttribute("data-highlighted");
        expect(firstBadge).not.toHaveAttribute("aria-selected", "true");
      });

      fireEvent.blur(secondBadge);
      await waitFor(() => {
        expect(secondBadge).not.toHaveAttribute("data-highlighted");
        expect(secondBadge).not.toHaveAttribute("aria-selected", "true");
      });
    }
  });

  test("handles badge list keyboard navigation", async () => {
    const onValueChange = vi.fn();

    renderCombobox({
      value: ["kickflip", "heelflip"],
      onValueChange,
      multiple: true,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder(true));
    const badges = screen.getAllByRole("option");

    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowLeft" });

    await waitFor(() => {
      expect(badges[1]).toHaveAttribute("data-highlighted", "");
      expect(badges[1]).toHaveAttribute("aria-selected", "true");
    });

    fireEvent.keyDown(input, { key: "ArrowLeft" });
    await waitFor(() => {
      expect(badges[0]).toHaveAttribute("data-highlighted", "");
      expect(badges[0]).toHaveAttribute("aria-selected", "true");
    });

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith(["heelflip"]);

    fireEvent.keyDown(input, { key: "ArrowRight" });
    await waitFor(() => {
      expect(badges[0]).not.toHaveAttribute("data-highlighted");
      expect(badges[0]).not.toHaveAttribute("aria-selected", "true");
    });
  });

  test("handles backspace and delete with empty input to remove last badge", async () => {
    const onValueChange = vi.fn();
    renderCombobox({
      value: ["kickflip", "heelflip"],
      multiple: true,
      onValueChange,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder(true));

    fireEvent.keyDown(input, { key: "Backspace" });
    expect(onValueChange).toHaveBeenCalledWith(["kickflip"]);

    onValueChange.mockReset();
    fireEvent.keyDown(input, { key: "Delete" });
    expect(onValueChange).toHaveBeenCalledWith(["kickflip"]);
  });

  test("handles backspace and delete with highlighted badge", async () => {
    const onValueChange = vi.fn();
    renderCombobox({
      value: ["kickflip", "heelflip", "fs-540"],
      multiple: true,
      onValueChange,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder(true));
    const badges = screen.getAllByRole("option");

    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowLeft" });
    fireEvent.keyDown(input, { key: "ArrowLeft" });

    await waitFor(() => {
      expect(badges[1]).toHaveAttribute("data-highlighted", "");
    });

    fireEvent.keyDown(input, { key: "Backspace" });
    expect(onValueChange).toHaveBeenCalledWith(["kickflip", "fs-540"]);

    const updatedBadges = screen.getAllByRole("option");
    await waitFor(() => {
      expect(updatedBadges[0]).toHaveAttribute("data-highlighted", "");
    });

    onValueChange.mockReset();
    fireEvent.keyDown(input, { key: "Delete" });
    expect(onValueChange).toHaveBeenCalledWith(["heelflip", "fs-540"]);

    fireEvent.keyDown(input, { key: "ArrowRight" });
    fireEvent.keyDown(input, { key: "ArrowRight" });
    fireEvent.focus(input);

    const finalBadges = screen.getAllByRole("option");
    await waitFor(() => {
      expect(finalBadges[0]).not.toHaveAttribute("data-highlighted");
    });
  });

  test("handles backspace and delete with non-empty input", async () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();

    renderCombobox({
      value: ["kickflip", "heelflip"],
      multiple: true,
      onValueChange,
      onInputValueChange,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder(true));

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "test" } });

    await waitFor(() => {
      expect(onInputValueChange).toHaveBeenCalledWith("test");
    });

    onValueChange.mockReset();

    fireEvent.keyDown(input, { key: "Backspace" });
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Delete" });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("keeps the values of a read-only combobox", async () => {
    const onValueChange = vi.fn();
    renderCombobox({
      value: ["kickflip", "heelflip"],
      multiple: true,
      readOnly: true,
      onValueChange,
    });

    const input = screen.getByPlaceholderText(getInputPlaceholder(true));

    fireEvent.keyDown(input, { key: "Backspace" });
    fireEvent.keyDown(input, { key: "Delete" });

    fireEvent.keyDown(input, { key: "ArrowLeft" });
    const badge = screen.getByText("heelflip");
    await waitFor(() => expect(badge).toHaveAttribute("data-highlighted", ""));
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(badge).toHaveAttribute("data-highlighted", "");

    fireEvent.click(within(badge).getByRole("button"));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("stays open when the outside pointer down is prevented", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <Combobox.Root defaultOpen onOpenChange={onOpenChange}>
          <Combobox.Anchor>
            <Combobox.Input />
          </Combobox.Anchor>
          <Combobox.Content
            onPointerDownOutside={(event) => event.preventDefault()}
          >
            <Combobox.Item value="kickflip">Kickflip</Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
        <button type="button">Outside</button>
      </>,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  test("closes when focus moves outside", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <Combobox.Root defaultOpen onOpenChange={onOpenChange}>
          <Combobox.Anchor>
            <Combobox.Input />
          </Combobox.Anchor>
          <Combobox.Content>
            <Combobox.Item value="kickflip">Kickflip</Combobox.Item>
          </Combobox.Content>
        </Combobox.Root>
        <button type="button">Outside</button>
      </>,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    act(() => screen.getByRole("button", { name: "Outside" }).focus());

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  test("keeps focus in the input when an icon is pressed", () => {
    render(
      <Combobox.Root defaultOpen>
        <Combobox.Anchor>
          <svg data-testid="anchor-icon" />
          <Combobox.Input />
        </Combobox.Anchor>
        <Combobox.Content>
          <Combobox.Item value="kickflip">
            <svg data-testid="item-icon" />
            Kickflip
          </Combobox.Item>
        </Combobox.Content>
      </Combobox.Root>,
    );

    for (const testId of ["anchor-icon", "item-icon"]) {
      const isDefaultAllowed = fireEvent.pointerDown(
        screen.getByTestId(testId),
        { button: 0, pointerType: "mouse" },
      );
      expect(isDefaultAllowed).toBe(false);
    }
  });

  test("supports accessibility features", () => {
    renderCombobox();

    const input = screen.getByPlaceholderText(getInputPlaceholder());
    const label = screen.getByText("Favorite tricks");
    expect(input).toHaveAttribute("role", "combobox");
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(label).toHaveAttribute("for", input.id);
  });

  test("points aria-controls at the open listbox and omits it while closed", () => {
    renderCombobox();

    const input = screen.getByRole("combobox");
    const trigger = screen.getByTestId("trigger");

    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).not.toHaveAttribute("aria-controls");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-controls");

    fireEvent.click(trigger);

    const listbox = screen.getByRole("listbox");
    expect(listbox.id).not.toBe("");
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveAttribute("aria-controls", listbox.id);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", listbox.id);
    expect(document.getElementById(input.getAttribute("aria-controls")!)).toBe(
      listbox,
    );

    fireEvent.keyDown(input, { key: "Escape" });

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).not.toHaveAttribute("aria-controls");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-controls");
  });

  test("points aria-controls at a force-mounted listbox only while open", () => {
    render(
      <Combobox.Root>
        <Combobox.Input />
        <Combobox.Trigger data-testid="trigger" />
        <Combobox.Content forceMount>
          <Combobox.Item value="kickflip">Kickflip</Combobox.Item>
        </Combobox.Content>
      </Combobox.Root>,
    );

    const input = screen.getByRole("combobox");
    const trigger = screen.getByTestId("trigger");

    expect(input).not.toHaveAttribute("aria-controls");
    expect(trigger).not.toHaveAttribute("aria-controls");

    fireEvent.click(trigger);

    const listbox = screen.getByRole("listbox");
    expect(listbox.id).not.toBe("");
    expect(input).toHaveAttribute("aria-controls", listbox.id);
    expect(trigger).toHaveAttribute("aria-controls", listbox.id);
    expect(document.getElementById(input.getAttribute("aria-controls")!)).toBe(
      listbox,
    );
  });

  test("handles badge item accessibility attributes", async () => {
    renderCombobox({
      value: ["kickflip", "heelflip"],
      multiple: true,
    });

    const badges = screen.getAllByRole("option");
    expect(badges).toHaveLength(2);

    expect(badges[0]).toHaveAttribute("aria-posinset", "1");
    expect(badges[0]).toHaveAttribute("aria-setsize", "2");
    expect(badges[0]).toHaveAttribute("aria-orientation", "horizontal");
    expect(badges[0]).toHaveAttribute("data-orientation", "horizontal");

    expect(badges[1]).toHaveAttribute("aria-posinset", "2");
    expect(badges[1]).toHaveAttribute("aria-setsize", "2");
  });
});
