import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, test, vi } from "vitest";

import * as Mention from "../src/index";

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

global.getComputedStyle = vi.fn().mockReturnValue({
  getPropertyValue: () => "16px",
  lineHeight: "24px",
});

const placeholder = "Type @ to mention...";

describe("Mention", () => {
  function renderMention(props: Mention.MentionRootProps = {}) {
    return render(
      <Mention.Root {...props}>
        <Mention.Label>Mention users</Mention.Label>
        <Mention.Input placeholder={placeholder} />
        <Mention.Portal>
          <Mention.Content>
            <Mention.Item value="kickflip">Kickflip</Mention.Item>
            <Mention.Item value="heelflip">Heelflip</Mention.Item>
            <Mention.Item value="fs-540">FS 540</Mention.Item>
          </Mention.Content>
        </Mention.Portal>
      </Mention.Root>,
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

  test("does not re-render on pointer moves over the highlighted option", async () => {
    const { Option, onRender } = createRenderCounter();
    const onPartRender = vi.fn();
    const onPointerMove = vi.fn();

    function InputField(props: React.ComponentPropsWithRef<"input">) {
      onPartRender("input");
      return <input {...props} />;
    }
    function ContentBox(props: React.ComponentPropsWithRef<"div">) {
      onPartRender("content");
      return <div {...props} />;
    }

    render(
      <Mention.Root>
        <Mention.Input asChild>
          <InputField />
        </Mention.Input>
        <Mention.Content asChild>
          <ContentBox>
            {["kickflip", "heelflip", "fs-540"].map((value) => (
              <Mention.Item
                key={value}
                value={value}
                asChild
                onPointerMove={onPointerMove}
              >
                <Option>{value}</Option>
              </Mention.Item>
            ))}
          </ContentBox>
        </Mention.Content>
      </Mention.Root>,
    );

    const input = screen.getByRole("combobox");
    await userEvent.type(input, "@");
    const kickflip = await screen.findByRole("option", { name: "kickflip" });
    const heelflip = screen.getByRole("option", { name: "heelflip" });
    await waitFor(() =>
      expect(input).toHaveAttribute("aria-activedescendant", kickflip.id),
    );
    onRender.mockClear();
    onPartRender.mockClear();

    for (let index = 0; index < 10; index++) fireEvent.pointerMove(kickflip);
    expect(onPointerMove).toHaveBeenCalledTimes(10);
    expect(onRender).not.toHaveBeenCalled();
    expect(onPartRender).not.toHaveBeenCalled();

    for (let index = 0; index < 10; index++) fireEvent.pointerMove(heelflip);
    expect(heelflip).toHaveAttribute("data-highlighted");
    expect(input).toHaveAttribute("aria-activedescendant", heelflip.id);
    expect(onRender.mock.calls).toEqual([["kickflip"], ["heelflip"]]);
    expect(onPartRender.mock.calls).toEqual([["input"], ["content"]]);
  });

  test("keeps the input pointed at a highlighted option that is filtered out and back", async () => {
    const user = userEvent.setup({ delay: null });
    renderMention();
    const input = screen.getByRole("combobox");

    await user.type(input, "@");
    const kickflip = await screen.findByRole("option", { name: "Kickflip" });
    await waitFor(() =>
      expect(input).toHaveAttribute("aria-activedescendant", kickflip.id),
    );
    fireEvent.pointerMove(kickflip);

    await user.keyboard("h");
    expect(
      screen.queryByRole("option", { name: "Kickflip" }),
    ).not.toBeInTheDocument();
    await user.keyboard("{Backspace}");
    const returnedKickflip = screen.getByRole("option", { name: "Kickflip" });
    fireEvent.pointerMove(returnedKickflip);
    expect(returnedKickflip).toHaveAttribute("data-highlighted");
    expect(input).toHaveAttribute("aria-activedescendant", returnedKickflip.id);

    fireEvent.pointerMove(screen.getByRole("option", { name: "Heelflip" }));
    fireEvent.pointerMove(returnedKickflip);
    expect(input).toHaveAttribute("aria-activedescendant", returnedKickflip.id);

    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      screen.getByRole("option", { name: "Heelflip" }).id,
    );
  });

  test.each([false, true])(
    "only re-renders changed highlights with function children %s",
    async (hasRenderProp) => {
      const { Option, onRender } = createRenderCounter();

      const values = Array.from({ length: 20 }, (_, index) => `trick-${index}`);
      function renderOptions() {
        return values.map((value) => (
          <Mention.Item key={value} value={value} asChild>
            <Option>{value}</Option>
          </Mention.Item>
        ));
      }

      render(
        <Mention.Root>
          <Mention.Input />
          <Mention.Content>
            {hasRenderProp ? renderOptions : renderOptions()}
          </Mention.Content>
        </Mention.Root>,
      );

      const input = screen.getByRole<HTMLInputElement>("combobox");
      await userEvent.type(input, "@");
      await waitFor(() =>
        expect(input).toHaveAttribute("aria-activedescendant"),
      );
      const options = screen.getAllByRole("option");
      expect(options).toHaveLength(values.length);
      onRender.mockClear();

      for (const character of "trick") {
        await act(async () => {
          fireEvent.change(input, {
            target: { value: input.value + character },
          });
          await new Promise(requestAnimationFrame);
        });
      }
      expect(input).toHaveValue("@trick");
      expect(onRender).not.toHaveBeenCalled();

      for (let index = 1; index < 11; index++) {
        onRender.mockClear();
        fireEvent.keyDown(input, { key: "ArrowDown" });
        const active = options[index]!;
        expect(active).toHaveAttribute("data-highlighted");
        expect(input).toHaveAttribute("aria-activedescendant", active.id);
        expect(onRender.mock.calls.map(([id]) => id)).toEqual(
          values.slice(index - 1, index + 1),
        );
      }

      onRender.mockClear();
      fireEvent.change(input, { target: { value: "@trick-1" } });
      expect(input).toHaveValue("@trick-1");
      expect(screen.getAllByRole("option")).toHaveLength(11);
      expect(screen.getByText("trick-19")).toBe(options[19]);
      expect(onRender).not.toHaveBeenCalledWith("trick-19");
    },
  );

  test.each([false, true])(
    "reads the latest options on reopen with forceMount %s",
    async (forceMount) => {
      const getOptions = vi.fn(() => ["kickflip"]);

      render(
        <Mention.Root>
          <Mention.Input />
          <Mention.Content forceMount={forceMount}>
            {() =>
              getOptions().map((value) => (
                <Mention.Item key={value} value={value}>
                  {value}
                </Mention.Item>
              ))
            }
          </Mention.Content>
        </Mention.Root>,
      );

      const input = screen.getByRole("combobox");
      await userEvent.type(input, "@");
      expect(screen.getByRole("option")).toHaveTextContent("kickflip");
      await userEvent.keyboard("{Escape}");
      expect(input).toHaveAttribute("aria-expanded", "false");

      getOptions.mockReturnValue(["heelflip"]);
      await userEvent.clear(input);
      await userEvent.type(input, "@");
      expect(screen.getByRole("option")).toHaveTextContent("heelflip");
    },
  );

  test("only updates changed selections and uses the latest value on click", async () => {
    const onValueChange = vi.fn();
    const { Option, onRender } = createRenderCounter();

    const content = (
      <Mention.Content forceMount>
        {["kickflip", "heelflip", "tre"].map((value) => (
          <Mention.Item key={value} value={value} asChild>
            <Option>{value}</Option>
          </Mention.Item>
        ))}
      </Mention.Content>
    );
    function list(value: string[]) {
      return (
        <Mention.Root value={value} onValueChange={onValueChange}>
          <Mention.Input />
          {content}
        </Mention.Root>
      );
    }

    const { rerender } = render(list(["kickflip"]));
    const input = screen.getByRole("combobox");
    await userEvent.type(input, "@");
    await waitFor(() => expect(input).toHaveAttribute("aria-activedescendant"));
    onRender.mockClear();
    rerender(list(["heelflip"]));
    expect(onRender.mock.calls).toEqual([["kickflip"], ["heelflip"]]);
    expect(screen.getByText("heelflip")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.click(screen.getByText("tre"));
    expect(onValueChange).toHaveBeenCalledWith(["heelflip", "tre"]);
    expect(input).toHaveValue("@tre ");
  });

  test("renders without crashing", () => {
    renderMention();
    expect(screen.getByText("Mention users")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(placeholder)).toBeInTheDocument();
  });

  test("handles controlled state", async () => {
    const onOpenChange = vi.fn();
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();

    renderMention({
      onOpenChange,
      onValueChange,
      onInputValueChange,
    });

    const input = screen.getByPlaceholderText(placeholder);

    expect(input).toHaveValue("");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await userEvent.type(input, "@");
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });

    const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
    await waitFor(() => {
      fireEvent.click(kickflipOption);
    });

    expect(onValueChange).toHaveBeenCalledWith(["kickflip"]);
    expect(onInputValueChange).toHaveBeenCalledWith("@kickflip ");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test("handles keyboard navigation", async () => {
    const onValueChange = vi.fn();
    renderMention({ onValueChange });

    const input = screen.getByPlaceholderText(placeholder);

    await userEvent.type(input, "@");
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });

    // Wait for requestAnimationFrame to complete.
    await new Promise((resolve) => requestAnimationFrame(resolve));

    fireEvent.keyDown(input, { key: "ArrowDown" });
    await waitFor(() => {
      const options = screen.getAllByRole("option");
      expect(options[1]).toHaveAttribute("data-highlighted", "");
    });

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueChange).toHaveBeenCalledWith(["heelflip"]);
    expect(input).toHaveValue("@heelflip ");
  });

  test("handles disabled state", async () => {
    const onValueChange = vi.fn();
    renderMention({ disabled: true, onValueChange });

    const input = screen.getByPlaceholderText(placeholder);
    expect(input).toBeDisabled();

    await userEvent.type(input, "@kickflip");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("handles read only state", async () => {
    const onValueChange = vi.fn();
    renderMention({ readonly: true, onValueChange });

    const input = screen.getByPlaceholderText(placeholder);
    expect(input).toHaveAttribute("readonly");

    await userEvent.type(input, "@kickflip");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("handles default filtering", async () => {
    renderMention();
    const input = screen.getByPlaceholderText(placeholder);

    await userEvent.type(input, "@");
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });

    await userEvent.type(input, "kck");
    await waitFor(() => {
      expect(screen.getByText("Kickflip")).toBeInTheDocument();
      expect(screen.queryByText("Heelflip")).not.toBeInTheDocument();
      expect(screen.queryByText("FS 540")).not.toBeInTheDocument();
    });
  });

  test("handles exact match filtering", async () => {
    renderMention({ exactMatch: true });
    const input = screen.getByPlaceholderText(placeholder);

    await userEvent.type(input, "@");
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });

    await userEvent.type(input, "kickflip");
    await waitFor(() => {
      expect(screen.getByText("Kickflip")).toBeInTheDocument();
      expect(screen.queryByText("Heelflip")).not.toBeInTheDocument();
      expect(screen.queryByText("FS 540")).not.toBeInTheDocument();
    });
  });

  test("handles custom filtering", async () => {
    const customFilter = (options: string[], term: string) =>
      options.filter((option) =>
        option.toLowerCase().includes(term.toLowerCase()),
      );

    renderMention({ onFilter: customFilter });
    const input = screen.getByPlaceholderText(placeholder);

    await userEvent.type(input, "@");
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });

    await userEvent.type(input, "KICKFLIP");
    await waitFor(() => {
      expect(screen.getByText("Kickflip")).toBeInTheDocument();
      expect(screen.queryByText("Heelflip")).not.toBeInTheDocument();
      expect(screen.queryByText("FS 540")).not.toBeInTheDocument();
    });
  });

  test("handles custom trigger character", async () => {
    const onOpenChange = vi.fn();
    renderMention({ trigger: "#", onOpenChange });

    const input = screen.getByPlaceholderText(placeholder);

    await userEvent.type(input, "@");
    expect(onOpenChange).not.toHaveBeenCalledWith(true);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    // Clear the input and wait for state to update.
    fireEvent.change(input, { target: { value: "" } });

    fireEvent.change(input, { target: { value: "#" } });
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });
  });

  test("supports RTL direction", async () => {
    renderMention({ dir: "rtl" });
    const input = screen.getByPlaceholderText(placeholder);

    await userEvent.type(input, "@");

    const content = screen.getByRole("listbox");

    await waitFor(() => {
      expect(content).toBeInTheDocument();
    });

    expect(input).toHaveAttribute("dir", "rtl");
    expect(content).toHaveAttribute("dir", "rtl");
  });

  test("handles backspace deletion of mentions", async () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    renderMention({ onValueChange, onInputValueChange });

    const input = screen.getByPlaceholderText(placeholder);

    if (!(input instanceof HTMLInputElement)) {
      throw new Error("Input element not found");
    }

    await userEvent.type(input, "@kickflip");
    const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
    await waitFor(() => {
      fireEvent.click(kickflipOption);
    });

    input.setSelectionRange(9, 9); // Position cursor at end of mention.
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    expect(onInputValueChange).toHaveBeenLastCalledWith("");

    fireEvent.change(input, { target: { value: "" } });
    onValueChange.mockClear();
    onInputValueChange.mockClear();

    await userEvent.type(input, "@kickflip");
    await waitFor(() => {
      fireEvent.click(kickflipOption);
    });

    input.setSelectionRange(10, 10); // After space.
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(onValueChange).not.toHaveBeenCalled(); // Should only remove space.
    expect(onInputValueChange).toHaveBeenCalledWith("@kickflip");
  });

  test("handles Cmd/Ctrl backspace deletion of mentions", async () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    renderMention({ onValueChange, onInputValueChange });

    const input = screen.getByPlaceholderText(placeholder);

    if (!(input instanceof HTMLInputElement)) {
      throw new Error("Input element not found");
    }

    await userEvent.type(input, "@kickflip");
    const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
    await waitFor(() => {
      fireEvent.click(kickflipOption);
    });

    await userEvent.type(input, "some text @heelflip");
    const heelflipOption = screen.getByRole("option", { name: "Heelflip" });
    await waitFor(() => {
      fireEvent.click(heelflipOption);
    });

    input.setSelectionRange(29, 29); // End of input after "@heelflip ".
    fireEvent.keyDown(input, { key: "Backspace", metaKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith(["kickflip"]);
    expect(onInputValueChange).toHaveBeenLastCalledWith("@kickflip some text ");

    fireEvent.change(input, { target: { value: "@kickflip some text " } });

    onValueChange.mockClear();
    onInputValueChange.mockClear();

    input.setSelectionRange(9, 9); // After "@kickflip".
    fireEvent.keyDown(input, { key: "Backspace", metaKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    expect(onInputValueChange).toHaveBeenLastCalledWith("some text ");
  });

  test("leaves Ctrl or Cmd with Home or End to the input while the list is open", async () => {
    renderMention();
    const input = screen.getByPlaceholderText(placeholder);

    await userEvent.type(input, "@");
    await screen.findByRole("listbox");

    for (const key of ["Home", "End"]) {
      expect(fireEvent.keyDown(input, { key, ctrlKey: true })).toBe(true);
      expect(fireEvent.keyDown(input, { key, metaKey: true })).toBe(true);
      expect(fireEvent.keyDown(input, { key })).toBe(false);
    }
  });

  test("deletes the whole mention on a phone keyboard's backspace", async () => {
    const onValueChange = vi.fn();
    renderMention({ onValueChange });
    const input = screen.getByPlaceholderText<HTMLInputElement>(placeholder);

    await userEvent.type(input, "@kick");
    fireEvent.click(await screen.findByRole("option", { name: "Kickflip" }));
    expect(input).toHaveValue("@kickflip ");

    input.setSelectionRange(9, 9);
    const isDefaultAllowed = fireEvent(
      input,
      new InputEvent("beforeinput", {
        inputType: "deleteContentBackward",
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(isDefaultAllowed).toBe(false);
    expect(input).toHaveValue("");
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  test("keeps focus in the input when an icon in an item is pressed", async () => {
    render(
      <Mention.Root>
        <Mention.Input placeholder={placeholder} />
        <Mention.Content>
          <Mention.Item value="kickflip">
            <svg data-testid="icon" />
            Kickflip
          </Mention.Item>
        </Mention.Content>
      </Mention.Root>,
    );

    await userEvent.type(screen.getByPlaceholderText(placeholder), "@");

    expect(
      fireEvent.pointerDown(await screen.findByTestId("icon"), { button: 0 }),
    ).toBe(false);
  });

  test("stays open when the outside pointer down is prevented", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <Mention.Root onOpenChange={onOpenChange}>
          <Mention.Input placeholder={placeholder} />
          <Mention.Content
            onPointerDownOutside={(event) => event.preventDefault()}
          >
            <Mention.Item value="kickflip">Kickflip</Mention.Item>
          </Mention.Content>
        </Mention.Root>
        <button type="button">Outside</button>
      </>,
    );

    await userEvent.type(screen.getByPlaceholderText(placeholder), "@");
    await screen.findByRole("listbox");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    onOpenChange.mockClear();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  test("stays open when the list is pressed outside its items", async () => {
    const onPointerDownOutside = vi.fn();
    render(
      <Mention.Root>
        <Mention.Input placeholder={placeholder} />
        <Mention.Content onPointerDownOutside={onPointerDownOutside}>
          <div>People</div>
          <Mention.Item value="kickflip">Kickflip</Mention.Item>
        </Mention.Content>
      </Mention.Root>,
    );

    await userEvent.type(screen.getByPlaceholderText(placeholder), "@");
    await screen.findByRole("listbox");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    fireEvent.pointerDown(screen.getByText("People"));

    expect(onPointerDownOutside).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  test("closes when focus moves outside", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <Mention.Root onOpenChange={onOpenChange}>
          <Mention.Input placeholder={placeholder} />
          <Mention.Content>
            <Mention.Item value="kickflip">Kickflip</Mention.Item>
          </Mention.Content>
        </Mention.Root>
        <button type="button">Outside</button>
      </>,
    );

    await userEvent.type(screen.getByPlaceholderText(placeholder), "@");
    await screen.findByRole("listbox");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    act(() => screen.getByRole("button", { name: "Outside" }).focus());

    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(false));
  });

  test("supports accessibility features", () => {
    renderMention();
    const input = screen.getByPlaceholderText(placeholder);
    const label = screen.getByText("Mention users");

    expect(input).toHaveAttribute("role", "combobox");
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(label).toHaveAttribute("for", input.id);
  });

  test("removes a mention in the middle of text and updates positions correctly", async () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();

    renderMention({ onValueChange, onInputValueChange });

    const input = screen.getByPlaceholderText(placeholder);

    if (!(input instanceof HTMLInputElement)) {
      throw new Error("Input element not found");
    }

    await userEvent.type(input, "@kickflip");
    const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
    await waitFor(() => {
      fireEvent.click(kickflipOption);
    });

    await userEvent.type(input, "and @heelflip");
    const heelflipOption = screen.getByRole("option", { name: "Heelflip" });
    await waitFor(() => {
      fireEvent.click(heelflipOption);
    });

    expect(input.value).toBe("@kickflip and @heelflip ");

    // After "@kickflip".
    input.setSelectionRange(9, 9);
    fireEvent.keyDown(input, { key: "Backspace", metaKey: true });

    await waitFor(() => {
      expect(onValueChange).toHaveBeenLastCalledWith(["heelflip"]);
      expect(onInputValueChange).toHaveBeenLastCalledWith("and @heelflip ");
    });

    expect(input.value).toBe("and @heelflip ");
  });

  test("allows mention trigger in middle of text and preserves text after", async () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    renderMention({ onValueChange, onInputValueChange });

    const input = screen.getByPlaceholderText(placeholder);

    if (!(input instanceof HTMLInputElement)) {
      throw new Error("Input element not found");
    }

    await userEvent.type(input, "@kickflip");
    const kickflipOption = screen.getByRole("option", { name: "Kickflip" });
    await waitFor(() => {
      fireEvent.click(kickflipOption);
    });

    await userEvent.type(input, " and then ");

    await userEvent.type(input, "@heelflip");
    const heelflipOption = screen.getByRole("option", { name: "Heelflip" });
    await waitFor(() => {
      fireEvent.click(heelflipOption);
    });

    expect(input.value).toBe("@kickflip  and then @heelflip ");
    expect(onValueChange).toHaveBeenLastCalledWith(["kickflip", "heelflip"]);
  });

  describe("highlighter sync", () => {
    function getInput() {
      const input = screen.getByPlaceholderText(placeholder);

      if (!(input instanceof HTMLInputElement)) {
        throw new Error("Input element not found");
      }

      return input;
    }

    async function addMention(
      input: HTMLInputElement,
      text: string,
      option: string,
    ) {
      await userEvent.type(input, text);
      await waitFor(() => {
        fireEvent.click(screen.getByRole("option", { name: option }));
      });
    }

    async function renderTwoMentions(between: string, second = "Heelflip") {
      const onValueChange = vi.fn();
      const { container } = renderMention({ onValueChange });
      const input = getInput();

      await addMention(input, "@kickflip", "Kickflip");
      await addMention(input, `${between}@${second.toLowerCase()}`, second);

      function getTags() {
        return Array.from(container.querySelectorAll("[data-tag]")).map(
          (node) => node.textContent,
        );
      }

      return { input, onValueChange, getTags };
    }

    test("drops highlights and values when clearing through the input ref", async () => {
      const { input, getTags, onValueChange } = await renderTwoMentions("and ");

      input.value = "";

      await waitFor(() => expect(getTags()).toEqual([]));
      expect(onValueChange).toHaveBeenLastCalledWith([]);

      await addMention(input, "@kick", "Kickflip");
      expect(input.value).toBe("@kickflip ");
      expect(getTags()).toEqual(["@kickflip"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["kickflip"]);
    });

    test("keeps highlighters synced while backspacing between two mentions", async () => {
      const { input, onValueChange, getTags } = await renderTwoMentions("hi ");

      expect(input.value).toBe("@kickflip hi @heelflip ");
      expect(getTags()).toEqual(["@kickflip", "@heelflip"]);

      input.setSelectionRange(13, 13);

      for (const value of [
        "@kickflip hi@heelflip ",
        "@kickflip h@heelflip ",
        "@kickflip @heelflip ",
        "@kickflip@heelflip ",
      ]) {
        await userEvent.keyboard("{Backspace}");
        expect(input.value).toBe(value);
        expect(getTags()).toEqual(["@kickflip", "@heelflip"]);
      }

      await userEvent.keyboard("{Backspace}");
      expect(input.value).toBe("@heelflip ");
      expect(getTags()).toEqual(["@heelflip"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["heelflip"]);
    });

    test("keeps highlighters synced when deleting a selection across a mention", async () => {
      const { input, onValueChange, getTags } =
        await renderTwoMentions("hello ");

      expect(input.value).toBe("@kickflip hello @heelflip ");

      input.setSelectionRange(0, 15);
      fireEvent.keyDown(input, { key: "Backspace" });

      expect(input.value).toBe(" @heelflip ");
      expect(getTags()).toEqual(["@heelflip"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["heelflip"]);
    });

    test("keeps the other instance when backspacing one of two duplicate mentions", async () => {
      const { input, onValueChange, getTags } = await renderTwoMentions(
        "and ",
        "Kickflip",
      );

      expect(input.value).toBe("@kickflip and @kickflip ");
      expect(getTags()).toEqual(["@kickflip", "@kickflip"]);

      input.setSelectionRange(9, 9);
      fireEvent.keyDown(input, { key: "Backspace" });

      expect(input.value).toBe("and @kickflip ");
      expect(getTags()).toEqual(["@kickflip"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["kickflip"]);
    });

    test("keeps highlighters synced when adding a mention before another one", async () => {
      const { container } = renderMention();
      const input = getInput();

      await addMention(input, "a @heelflip", "Heelflip");
      expect(input.value).toBe("a @heelflip ");

      await userEvent.type(input, " @kic", {
        initialSelectionStart: 1,
        initialSelectionEnd: 1,
      });
      await waitFor(() => {
        fireEvent.click(screen.getByRole("option", { name: "Kickflip" }));
      });

      expect(input.value).toBe("a @kickflip  @heelflip ");
      expect(
        Array.from(container.querySelectorAll("[data-tag]")).map(
          (node) => node.textContent,
        ),
      ).toEqual(["@kickflip", "@heelflip"]);
    });

    test.each(["click", "Enter"])(
      "inserts directly before an existing mention with %s",
      async (action) => {
        const { input, getTags } = await renderTwoMentions("and ");
        input.setSelectionRange(0, 0);
        await userEvent.keyboard("@heel");

        const option = await screen.findByRole("option", { name: "Heelflip" });
        if (action === "click") {
          await userEvent.click(option);
        } else {
          await waitFor(() =>
            expect(option).toHaveAttribute("data-highlighted"),
          );
          await userEvent.keyboard("{Enter}");
        }

        expect(input.value).toBe("@heelflip @kickflip and @heelflip ");
        expect(getTags()).toEqual(["@heelflip", "@kickflip", "@heelflip"]);
        expect(input.selectionStart).toBe(10);
        await userEvent.keyboard("{ArrowRight}");
        expect(input.selectionStart).toBe(19);
      },
    );

    test("deletes a whole mention on forward delete", async () => {
      const { input, onValueChange, getTags } = await renderTwoMentions("hi ");

      input.setSelectionRange(13, 13);
      fireEvent.keyDown(input, { key: "Delete" });

      expect(input.value).toBe("@kickflip hi ");
      expect(getTags()).toEqual(["@kickflip"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["kickflip"]);
    });

    test("drops a mention when typing over it", async () => {
      const { input, onValueChange, getTags } = await renderTwoMentions("hi ");

      await userEvent.type(input, "x", {
        initialSelectionStart: 0,
        initialSelectionEnd: 12,
      });

      expect(input.value).toBe("x @heelflip ");
      expect(getTags()).toEqual(["@heelflip"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["heelflip"]);
    });

    test("deletes the whole mention when a selection covers part of it", async () => {
      const { input, onValueChange, getTags } = await renderTwoMentions("hi ");

      input.setSelectionRange(5, 12);
      fireEvent.keyDown(input, { key: "Backspace" });

      expect(input.value).toBe(" @heelflip ");
      expect(getTags()).toEqual(["@heelflip"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["heelflip"]);
    });

    test("leaves mentions alone on backspace during composition", async () => {
      const { input, getTags } = await renderTwoMentions("hi ");

      input.setSelectionRange(9, 9);
      fireEvent.keyDown(input, { key: "Backspace", isComposing: true });

      expect(input.value).toBe("@kickflip hi @heelflip ");
      expect(getTags()).toEqual(["@kickflip", "@heelflip"]);
    });

    test("drops a cut mention and keeps later highlighters synced", async () => {
      const { input, onValueChange, getTags } = await renderTwoMentions("hi ");

      input.setSelectionRange(0, 10);
      await userEvent.cut();

      expect(input.value).toBe("hi @heelflip ");
      expect(getTags()).toEqual(["@heelflip"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["heelflip"]);
    });

    test("keeps highlighters synced when pasting a mention before another one", async () => {
      const onValueChange = vi.fn();
      const { container } = renderMention({ onValueChange });
      const input = getInput();

      await addMention(input, "@heelflip", "Heelflip");

      input.setSelectionRange(0, 0);
      fireEvent.paste(input, {
        clipboardData: { getData: () => "@kickflip " },
      });

      await waitFor(() => {
        expect(input.value).toBe("@kickflip @heelflip ");
        expect(
          Array.from(container.querySelectorAll("[data-tag]")).map(
            (node) => node.textContent,
          ),
        ).toEqual(["@kickflip", "@heelflip"]);
        expect(onValueChange).toHaveBeenLastCalledWith([
          "heelflip",
          "kickflip",
        ]);
      });
    });
  });

  describe("multiple triggers", () => {
    const onMentionsChange = vi.fn<(mentions: Mention.MentionData[]) => void>();

    function renderTriggers(forceMount = false) {
      onMentionsChange.mockClear();
      const onValueChange = vi.fn();
      const { container } = render(
        <Mention.Root
          trigger={["@", "#"]}
          onMentionsChange={onMentionsChange}
          onValueChange={onValueChange}
        >
          <Mention.Input placeholder={placeholder} />
          <Mention.Portal>
            <Mention.Content forceMount={forceMount}>
              {(trigger) =>
                trigger === "#" ? (
                  <>
                    <Mention.Item value="general">general channel</Mention.Item>
                    <Mention.Item value="design">design channel</Mention.Item>
                  </>
                ) : (
                  <>
                    <Mention.Item value="general">General Lee</Mention.Item>
                    <Mention.Item value="olivia" label="C# Olivia #1">
                      Olivia
                    </Mention.Item>
                  </>
                )
              }
            </Mention.Content>
          </Mention.Portal>
        </Mention.Root>,
      );
      const input = screen.getByPlaceholderText(placeholder);

      if (!(input instanceof HTMLInputElement)) {
        throw new Error("Input element not found");
      }

      function getTags() {
        return Array.from(
          container.querySelectorAll<HTMLElement>("[data-tag]"),
        ).map((node) => [node.dataset.trigger, node.textContent]);
      }

      return { input, onValueChange, getTags };
    }

    function getOptions() {
      return screen.queryAllByRole("option").map((node) => node.textContent);
    }

    async function pick(name: string) {
      await userEvent.click(await screen.findByRole("option", { name }));
    }

    test("shows the items of the typed trigger and remembers it on each mention", async () => {
      const { input, onValueChange, getTags } = renderTriggers();

      await userEvent.type(input, "@");
      expect(getOptions()).toEqual(["General Lee", "Olivia"]);
      await pick("General Lee");

      await userEvent.type(input, "#");
      expect(getOptions()).toEqual(["general channel", "design channel"]);
      expect(screen.getByRole("listbox").id).toBe(
        input.getAttribute("aria-controls"),
      );
      expect(
        screen.getByRole("option", { name: "general channel" }),
      ).toHaveAttribute("aria-selected", "false");
      await pick("general channel");

      expect(input.value).toBe("@general #general ");
      expect(getTags()).toEqual([
        ["@", "@general"],
        ["#", "#general"],
      ]);
      expect(onValueChange).toHaveBeenLastCalledWith(["general", "general"]);
      expect(onMentionsChange).toHaveBeenLastCalledWith([
        { value: "general", trigger: "@", start: 0, end: 8 },
        { value: "general", trigger: "#", start: 9, end: 17 },
      ]);

      onMentionsChange.mockClear();
      await userEvent.type(input, "hi");
      expect(onMentionsChange).not.toHaveBeenCalled();
    });

    test("inserts a channel directly before a user mention", async () => {
      const { input, getTags } = renderTriggers();
      await userEvent.type(input, "@");
      await pick("General Lee");

      input.setSelectionRange(0, 0);
      await userEvent.keyboard("#des");
      expect(getOptions()).toEqual(["design channel"]);
      await pick("design channel");

      expect(input.value).toBe("#design @general ");
      expect(getTags()).toEqual([
        ["#", "#design"],
        ["@", "@general"],
      ]);
    });

    test.each([false, true])(
      "filters the new items when the caret moves to another trigger with forceMount %s",
      async (forceMount) => {
        const { input } = renderTriggers(forceMount);
        await userEvent.type(input, "#des @oli");
        expect(getOptions()).toEqual(["Olivia"]);

        input.setSelectionRange(4, 4);
        fireEvent.select(input);

        await waitFor(() => expect(getOptions()).toEqual(["design channel"]));
        await waitFor(() =>
          expect(screen.getByRole("option")).toHaveAttribute(
            "data-highlighted",
          ),
        );
        await userEvent.keyboard("{Enter}");
        expect(input.value).toBe("#design  @oli");
      },
    );

    test("closes when the caret moves past a mention after an unfinished trigger", async () => {
      const { input } = renderTriggers();
      await userEvent.type(input, "@");
      await pick("General Lee");

      input.setSelectionRange(0, 0);
      await userEvent.keyboard("#");
      expect(screen.getByRole("listbox")).toBeInTheDocument();

      input.setSelectionRange(9, 9);
      fireEvent.select(input);
      await waitFor(() =>
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
      );
    });

    test("treats another trigger inside a word as search text", async () => {
      const { input } = renderTriggers();
      await userEvent.type(input, "@gen#");
      await userEvent.keyboard("{Backspace}");
      expect(getOptions()).toEqual(["General Lee"]);
    });

    test("ignores triggers inside an inserted label", async () => {
      const { input } = renderTriggers();
      await userEvent.type(input, "@");
      await pick("Olivia");
      expect(input.value).toBe("@C# Olivia #1 ");
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });

    test("matches pasted mentions against the items of their own trigger", async () => {
      const { input, getTags } = renderTriggers();
      await userEvent.click(input);
      await userEvent.paste("@general ## #design @design");

      await waitFor(() =>
        expect(input.value).toBe("@general ## #design @design"),
      );
      expect(getTags()).toEqual([
        ["@", "@general"],
        ["#", "#design"],
      ]);
    });
  });

  describe("controlled input value", () => {
    function renderControlled(initialInputValue = "", inForm = false) {
      const onValueChange = vi.fn();
      const setters: {
        setInputValue: (value: string) => void;
        setValue: (value: string[]) => void;
      } = { setInputValue: () => {}, setValue: () => {} };

      function Controlled() {
        const [inputValue, setInputValue] = React.useState(initialInputValue);
        const [value, setValue] = React.useState<string[]>([]);
        setters.setInputValue = setInputValue;
        setters.setValue = setValue;

        return (
          <Mention.Root
            inputValue={inputValue}
            onInputValueChange={setInputValue}
            value={value}
            onValueChange={(nextValue) => {
              onValueChange(nextValue);
              setValue(nextValue);
            }}
          >
            <Mention.Input placeholder={placeholder} />
            <Mention.Portal>
              <Mention.Content>
                <Mention.Item value="kickflip">Kickflip</Mention.Item>
              </Mention.Content>
            </Mention.Portal>
          </Mention.Root>
        );
      }

      const { container } = render(
        inForm ? (
          <form>
            <Controlled />
          </form>
        ) : (
          <Controlled />
        ),
      );
      const input = screen.getByPlaceholderText(placeholder);

      if (!(input instanceof HTMLInputElement)) {
        throw new Error("Input element not found");
      }

      async function addMention() {
        await userEvent.type(input, "@kick");
        await waitFor(() => {
          fireEvent.click(screen.getByRole("option", { name: "Kickflip" }));
        });
        onValueChange.mockClear();
      }

      function getTags() {
        return Array.from(container.querySelectorAll("[data-tag]")).map(
          (node) => node.textContent,
        );
      }

      return { input, setters, onValueChange, addMention, getTags };
    }

    test("shows the initial input value", () => {
      const { input } = renderControlled("hello");

      expect(input.value).toBe("hello");
    });

    test("shows an input value set by the parent", () => {
      const { input, setters } = renderControlled();

      act(() => setters.setInputValue("hello"));

      expect(input.value).toBe("hello");
    });

    test("drops mentions when the parent clears the input and value", async () => {
      const { input, setters, onValueChange, addMention, getTags } =
        renderControlled();
      await addMention();
      expect(getTags()).toEqual(["@kickflip"]);

      act(() => {
        setters.setInputValue("");
        setters.setValue([]);
      });

      expect(input.value).toBe("");
      expect(getTags()).toEqual([]);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("removes the value of a mention the parent clears from the text", async () => {
      const { setters, onValueChange, addMention, getTags } =
        renderControlled();
      await addMention();

      act(() => setters.setInputValue(""));

      expect(getTags()).toEqual([]);
      expect(onValueChange).toHaveBeenCalledWith([]);
    });

    test("keeps a default value on the input", () => {
      render(
        <Mention.Root>
          <Mention.Input placeholder={placeholder} defaultValue="hello" />
        </Mention.Root>,
      );

      expect(screen.getByPlaceholderText(placeholder)).toHaveValue("hello");
    });

    test("clears the input on form reset", async () => {
      render(
        <form data-testid="form">
          <Mention.Root>
            <Mention.Input placeholder={placeholder} />
          </Mention.Root>
        </form>,
      );
      const input = screen.getByPlaceholderText(placeholder);
      await userEvent.type(input, "hello");

      act(() => {
        const form = screen.getByTestId("form");
        if (form instanceof HTMLFormElement) form.reset();
      });

      expect(input).toHaveValue("");
    });

    test("drops mentions the parent clears after a form reset", async () => {
      const { input, setters, onValueChange, addMention, getTags } =
        renderControlled("hi ", true);
      await addMention();
      expect(input.value).toBe("hi @kickflip ");

      act(() => {
        input.form?.reset();
      });
      expect(input.value).toBe("hi ");

      act(() => setters.setInputValue(""));

      expect(getTags()).toEqual([]);
      expect(onValueChange).toHaveBeenCalledWith([]);
    });

    test("keeps text cleared through the input ref", async () => {
      const inputRef = React.createRef<HTMLInputElement>();

      function Uncontrolled() {
        const [value, setValue] = React.useState<string[]>([]);

        return (
          <Mention.Root value={value} onValueChange={setValue}>
            <Mention.Input ref={inputRef} placeholder={placeholder} />
            <Mention.Portal>
              <Mention.Content>
                <Mention.Item value="kickflip">Kickflip</Mention.Item>
              </Mention.Content>
            </Mention.Portal>
            <button type="button" onClick={() => setValue([])}>
              Reset
            </button>
          </Mention.Root>
        );
      }

      render(<Uncontrolled />);
      const input = screen.getByPlaceholderText(placeholder);
      await userEvent.type(input, "@kick");
      await waitFor(() => {
        fireEvent.click(screen.getByRole("option", { name: "Kickflip" }));
      });

      act(() => {
        if (inputRef.current) inputRef.current.value = "";
      });
      fireEvent.click(screen.getByRole("button", { name: "Reset" }));

      expect(input).toHaveValue("");
    });

    test("keeps mentions the parent leaves in the text", async () => {
      const { input, setters, onValueChange, addMention, getTags } =
        renderControlled();
      await addMention();

      act(() => setters.setInputValue("@kickflip done"));

      expect(input.value).toBe("@kickflip done");
      expect(getTags()).toEqual(["@kickflip"]);
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });
  describe("search with no matches", () => {
    test("reopens the list after backspacing to a search that matches", async () => {
      renderMention();
      const input = screen.getByPlaceholderText(placeholder);

      await userEvent.type(input, "@kzzz");
      await waitFor(() =>
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
      );

      await userEvent.type(input, "{Backspace}{Backspace}", {
        skipClick: true,
      });
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

      await userEvent.type(input, "{Backspace}", { skipClick: true });
      await waitFor(() =>
        expect(
          screen.getAllByRole("option").map((option) => option.textContent),
        ).toEqual(["Kickflip"]),
      );
    });

    test("keeps a closed list closed without reporting open changes for a search with no matches", async () => {
      const onOpenChange = vi.fn();
      renderMention({ onOpenChange });
      const input = screen.getByPlaceholderText(placeholder);

      await userEvent.type(input, "@k");
      await waitFor(() =>
        expect(screen.getByRole("listbox")).toBeInTheDocument(),
      );
      await userEvent.keyboard("{Escape}");
      onOpenChange.mockClear();

      await userEvent.type(input, "z", { skipClick: true });

      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    test("reopens the list when typing continues after escape", async () => {
      renderMention();
      const input = screen.getByPlaceholderText(placeholder);

      await userEvent.type(input, "@k");
      await waitFor(() =>
        expect(screen.getByRole("listbox")).toBeInTheDocument(),
      );
      await userEvent.keyboard("{Escape}");
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

      await userEvent.type(input, "i", { skipClick: true });
      await waitFor(() =>
        expect(
          screen.getAllByRole("option").map((option) => option.textContent),
        ).toEqual(["Kickflip"]),
      );
    });

    test("opens for items that load after a search with no matches", async () => {
      function AsyncItems() {
        const [items, setItems] = React.useState<string[]>([]);
        React.useEffect(() => {
          const timeout = setTimeout(() => setItems(["kickflip"]), 50);
          return () => clearTimeout(timeout);
        }, []);
        return (
          <Mention.Root>
            <Mention.Input placeholder={placeholder} />
            <Mention.Portal>
              <Mention.Content>
                {items.map((item) => (
                  <Mention.Item key={item} value={item}>
                    {item}
                  </Mention.Item>
                ))}
              </Mention.Content>
            </Mention.Portal>
          </Mention.Root>
        );
      }
      render(<AsyncItems />);
      const input = screen.getByPlaceholderText(placeholder);

      await userEvent.type(input, "@k");
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
      await new Promise((resolve) => setTimeout(resolve, 100));

      await userEvent.type(input, "i", { skipClick: true });
      await waitFor(() =>
        expect(
          screen.getAllByRole("option").map((option) => option.textContent),
        ).toEqual(["kickflip"]),
      );
    });

    test("opens on the trigger before any items load", async () => {
      const onOpenChange = vi.fn();
      render(
        <Mention.Root onOpenChange={onOpenChange}>
          <Mention.Input placeholder={placeholder} />
          <Mention.Portal>
            <Mention.Content>
              <div>Loading</div>
            </Mention.Content>
          </Mention.Portal>
        </Mention.Root>,
      );

      await userEvent.type(screen.getByPlaceholderText(placeholder), "@");

      await waitFor(() =>
        expect(screen.getByRole("listbox")).toHaveTextContent("Loading"),
      );
      expect(onOpenChange).toHaveBeenCalledWith(true);
    });

    test("creates mentions from pasted text afterwards", async () => {
      const onValueChange = vi.fn();
      const { container } = renderMention({ onValueChange });
      const input = screen.getByPlaceholderText(
        placeholder,
      ) as HTMLInputElement;

      await userEvent.type(input, "@zzz ");
      await waitFor(() =>
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
      );

      await userEvent.paste("@kickflip ");

      await waitFor(() => {
        expect(input.value).toBe("@zzz @kickflip ");
        expect(
          Array.from(container.querySelectorAll("[data-tag]")).map(
            (node) => node.textContent,
          ),
        ).toEqual(["@kickflip"]);
      });
      expect(onValueChange).toHaveBeenLastCalledWith(["kickflip"]);
    });
  });
});
