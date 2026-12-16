import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { beforeAll, describe, expect, test, vi } from "vitest";

import * as BaseCommandStack from "@/registry/bases/base/ui/command-stack";
import * as RadixCommandStack from "@/registry/bases/radix/ui/command-stack";
import * as UiSdkCommandStack from "@/registry/bases/ui-sdk/ui/command-stack";

const items = ["Active", "Inactive"];

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});

type CommandStackModule =
  | typeof RadixCommandStack
  | typeof BaseCommandStack
  | typeof UiSdkCommandStack;

function Selectable({
  ui,
  selectionMode,
}: {
  ui: CommandStackModule;
  selectionMode: "single" | "multiple";
}) {
  const {
    CommandStack,
    CommandStackGroup,
    CommandStackItem,
    CommandStackList,
    CommandStackPage,
  } = ui;
  const [value, setValue] = React.useState<Record<string, string[]>>({});

  return (
    <>
      <CommandStack value={value} onValueChange={setValue}>
        <CommandStackList>
          <CommandStackPage value="root" selectionMode={selectionMode}>
            <CommandStackGroup>
              {items.map((item) => (
                <CommandStackItem key={item} value={item}>
                  {item}
                </CommandStackItem>
              ))}
            </CommandStackGroup>
          </CommandStackPage>
        </CommandStackList>
      </CommandStack>
      <output>{(value.root ?? []).join(",")}</output>
    </>
  );
}

function Nested({
  ui,
  onSelect,
}: {
  ui: CommandStackModule;
  onSelect?: (value: string) => void;
}) {
  const {
    CommandStack,
    CommandStackInput,
    CommandStackItem,
    CommandStackList,
    CommandStackPage,
  } = ui;

  return (
    <CommandStack>
      <CommandStackInput placeholder="What do you need?" />
      <CommandStackList>
        <CommandStackPage value="root">
          <CommandStackItem value="projects" page="projects">
            Projects
          </CommandStackItem>
          <CommandStackItem value="teams" page="teams">
            Teams
          </CommandStackItem>
        </CommandStackPage>
        <CommandStackPage value="projects" placeholder="Search projects...">
          <CommandStackItem value="alpha" onSelect={onSelect}>
            Alpha
          </CommandStackItem>
        </CommandStackPage>
        <CommandStackPage value="teams" placeholder="Search teams...">
          <CommandStackItem value="design" onSelect={onSelect}>
            Design
          </CommandStackItem>
          <CommandStackItem value="engineering" onSelect={onSelect}>
            Engineering
          </CommandStackItem>
        </CommandStackPage>
      </CommandStackList>
    </CommandStack>
  );
}

function getActiveOption() {
  const input = screen.getByRole("combobox");
  const id = input.getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : null;
}

function toggle(name: string) {
  act(() => {
    fireEvent.click(
      screen.getByRole("option", {
        name: new RegExp(`^${name}(\\s*, checked)?$`),
      }),
    );
  });
}

function getChecked(name: string) {
  const option = screen.getByRole("option", {
    name: new RegExp(`^${name}(\\s*, checked)?$`),
  });
  expect(option.hasAttribute("aria-checked")).toBe(false);
  return String(option.querySelector("[aria-label=', checked']") !== null);
}

function getValue() {
  return screen.getByRole("status").textContent;
}

describe.each([
  ["radix", RadixCommandStack, "Suggestions"],
  ["base", BaseCommandStack, "Suggestions"],
  ["ui-sdk", UiSdkCommandStack, "Search"],
] as const)("CommandStack (%s)", (_name, ui, unnamedLabel) => {
  test("toggles a single value repeatedly", () => {
    render(<Selectable ui={ui} selectionMode="single" />);

    for (let round = 0; round < 3; round++) {
      toggle("Active");
      expect(getValue()).toBe("Active");
      expect(getChecked("Active")).toBe("true");

      toggle("Active");
      expect(getValue()).toBe("");
      expect(getChecked("Active")).toBe("false");
    }

    toggle("Active");
    toggle("Inactive");
    expect(getValue()).toBe("Inactive");
    expect(getChecked("Active")).toBe("false");
    expect(getChecked("Inactive")).toBe("true");
  });

  test("adds and removes values in multiple mode", () => {
    render(<Selectable ui={ui} selectionMode="multiple" />);

    toggle("Active");
    toggle("Inactive");
    expect(getValue()).toBe("Active,Inactive");
    expect(getChecked("Active")).toBe("true");
    expect(getChecked("Inactive")).toBe("true");

    toggle("Active");
    expect(getValue()).toBe("Inactive");
    expect(getChecked("Active")).toBe("false");
    expect(getChecked("Inactive")).toBe("true");
  });

  test("leaves the checked word off navigation items", () => {
    const {
      CommandStack,
      CommandStackItem,
      CommandStackList,
      CommandStackPage,
    } = ui;
    render(
      <CommandStack>
        <CommandStackList>
          <CommandStackPage value="root">
            <CommandStackItem value="status" page="status">
              Status
            </CommandStackItem>
          </CommandStackPage>
        </CommandStackList>
      </CommandStack>,
    );

    expect(screen.getByRole("option", { name: "Status" })).toBeTruthy();
  });

  test("names the input and list after the input", () => {
    const {
      CommandStack,
      CommandStackInput,
      CommandStackItem,
      CommandStackList,
      CommandStackPage,
    } = ui;
    render(
      <CommandStack>
        <CommandStackInput placeholder="Filter..." />
        <CommandStackList>
          <CommandStackPage value="root">
            <CommandStackItem value="status">Status</CommandStackItem>
          </CommandStackPage>
        </CommandStackList>
      </CommandStack>,
    );

    expect(screen.getByRole("combobox", { name: "Filter..." })).toBeTruthy();
    expect(screen.getByRole("listbox", { name: "Filter..." })).toBeTruthy();
  });

  test("drops a nested page's name after going back", () => {
    const {
      CommandStack,
      CommandStackInput,
      CommandStackItem,
      CommandStackList,
      CommandStackPage,
    } = ui;
    render(
      <CommandStack>
        <CommandStackInput />
        <CommandStackList>
          <CommandStackPage value="root">
            <CommandStackItem value="projects" page="projects">
              Projects
            </CommandStackItem>
          </CommandStackPage>
          <CommandStackPage value="projects" placeholder="Search projects...">
            <CommandStackItem value="alpha">Alpha</CommandStackItem>
          </CommandStackPage>
        </CommandStackList>
      </CommandStack>,
    );

    act(() => {
      fireEvent.click(screen.getByRole("option", { name: "Projects" }));
    });
    expect(
      screen.getByRole("listbox", { name: "Search projects..." }),
    ).toBeTruthy();

    act(() => {
      fireEvent.keyDown(screen.getByRole("combobox"), { key: "Backspace" });
    });
    expect(screen.getByRole("listbox", { name: unnamedLabel })).toBeTruthy();
  });

  test("moves the highlight with arrow keys while focus stays in the input", async () => {
    const user = userEvent.setup();
    render(<Nested ui={ui} />);
    const input = screen.getByRole("combobox");

    await user.click(input);
    await user.keyboard("{ArrowDown}");
    expect(getActiveOption()).toBe("Teams");
    expect(document.activeElement).toBe(input);

    await user.keyboard("{ArrowUp}");
    expect(getActiveOption()).toBe("Projects");
    expect(document.activeElement).toBe(input);
  });

  test("opens a page with Enter and goes back with Backspace", async () => {
    const user = userEvent.setup();
    render(<Nested ui={ui} />);
    const input = screen.getByRole("combobox");

    await user.click(input);
    await user.keyboard("tea");
    expect(getActiveOption()).toBe("Teams");

    await user.keyboard("{Enter}");
    expect(screen.getByRole("combobox", { name: "Search teams..." })).toBe(
      input,
    );
    expect(input).toHaveProperty("value", "");
    expect(document.activeElement).toBe(input);
    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["Design", "Engineering"]);

    await user.keyboard("d{Backspace}");
    expect(screen.getByRole("combobox", { name: "Search teams..." })).toBe(
      input,
    );

    await user.keyboard("{Backspace}");
    expect(screen.getByRole("combobox", { name: "What do you need?" })).toBe(
      input,
    );
    expect(document.activeElement).toBe(input);
    expect(screen.getByRole("option", { name: "Projects" })).toBeTruthy();
  });

  test("keeps focus in the input when clicking an item and Back", async () => {
    const user = userEvent.setup();
    render(<Nested ui={ui} />);
    const input = screen.getByRole("combobox");

    await user.click(input);
    await user.click(screen.getByRole("option", { name: "Projects" }));
    expect(screen.getByRole("option", { name: "Alpha" })).toBeTruthy();
    expect(document.activeElement).toBe(input);

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("option", { name: "Projects" })).toBeTruthy();
    expect(document.activeElement).toBe(input);
  });

  test("leaves the list out of the tab order", () => {
    render(<Nested ui={ui} />);

    expect(screen.getByRole("listbox").getAttribute("tabindex")).toBe("-1");
  });

  test("passes the item's value to onSelect", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Nested ui={ui} onSelect={onSelect} />);

    await user.click(screen.getByRole("combobox"));
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("alpha");
  });
});

describe("CommandStack (ui-sdk)", () => {
  test("clears the search with Escape, then goes back, then lets it through", async () => {
    const user = userEvent.setup();
    const onDocumentKeyDown = vi.fn(
      (event: KeyboardEvent) => event.defaultPrevented,
    );
    document.addEventListener("keydown", onDocumentKeyDown);
    render(<Nested ui={UiSdkCommandStack} />);
    const input = screen.getByRole("combobox");

    await user.click(input);
    await user.keyboard("{Enter}a");
    await user.keyboard("{Escape}");
    expect(input).toHaveProperty("value", "");
    expect(screen.getByRole("option", { name: "Alpha" })).toBeTruthy();

    await user.keyboard("{Escape}");
    expect(screen.getByRole("option", { name: "Projects" })).toBeTruthy();
    expect(onDocumentKeyDown).toHaveLastReturnedWith(true);

    await user.keyboard("{Escape}");
    expect(onDocumentKeyDown).toHaveLastReturnedWith(false);
    document.removeEventListener("keydown", onDocumentKeyDown);
  });

  test("names the input after the root label first", () => {
    const { CommandStack, CommandStackInput, CommandStackList } =
      UiSdkCommandStack;
    render(
      <CommandStack label="Root label">
        <CommandStackInput aria-label="Input label" />
        <CommandStackList />
      </CommandStack>,
    );

    expect(screen.getByRole("combobox", { name: "Root label" })).toBeTruthy();
  });

  test("keeps the list's empty state after a page's own one unmounts", async () => {
    const user = userEvent.setup();
    const {
      CommandStack,
      CommandStackEmpty,
      CommandStackInput,
      CommandStackItem,
      CommandStackList,
      CommandStackPage,
    } = UiSdkCommandStack;
    render(
      <CommandStack>
        <CommandStackInput />
        <CommandStackList>
          <CommandStackEmpty>Nothing here.</CommandStackEmpty>
          <CommandStackPage value="root">
            <CommandStackEmpty>Nothing on root.</CommandStackEmpty>
            <CommandStackItem value="projects" page="projects">
              Projects
            </CommandStackItem>
          </CommandStackPage>
          <CommandStackPage value="projects">
            <CommandStackItem value="alpha">Alpha</CommandStackItem>
          </CommandStackPage>
        </CommandStackList>
      </CommandStack>,
    );

    await user.click(screen.getByRole("combobox"));
    await user.keyboard("{Enter}zzz");
    expect(screen.getByText("Nothing here.")).toBeTruthy();
  });
});
