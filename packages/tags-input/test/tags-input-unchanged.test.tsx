import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import * as TagsInput from "../src/index";

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const placeholder = "Add tag...";

function renderTagsInput({
  disabledTags = [],
  ...props
}: TagsInput.TagsInputRootProps & { disabledTags?: string[] } = {}) {
  const onValueChange = vi.fn();

  render(
    <TagsInput.Root onValueChange={onValueChange} {...props}>
      {({ value }) => (
        <>
          {value.map((tag) => (
            <TagsInput.Item
              key={tag}
              value={tag}
              disabled={disabledTags.includes(tag)}
            >
              <TagsInput.ItemText />
              <TagsInput.ItemDelete aria-label="Remove tag" />
            </TagsInput.Item>
          ))}
          <TagsInput.Input placeholder={placeholder} />
          <TagsInput.Clear aria-label="Clear tags" />
        </>
      )}
    </TagsInput.Root>,
  );

  return {
    user: userEvent.setup(),
    onValueChange,
    input: screen.getByPlaceholderText(placeholder),
    getTags: () =>
      Array.from(
        document.querySelectorAll("[data-dice-collection-item]"),
        (tag) => tag.textContent,
      ),
    getHighlightedTag: () =>
      document.querySelector("[data-highlighted]")?.textContent ?? null,
  };
}

function getTag(text: string) {
  const tag = screen.getByText(text).closest("[data-dice-collection-item]");
  if (!tag) throw new Error(`Tag "${text}" not found`);
  return tag;
}

function findEditInput() {
  return waitFor(() => {
    const editInput = document.querySelector("[data-editing] input");
    if (!editInput) throw new Error("Edit input not found");
    return editInput;
  });
}

describe("TagsInput display value", () => {
  const displayValue = (value: string) => `#${value}`;

  test("keeps the value when a tag is saved without edits", async () => {
    const { user, onValueChange, getTags } = renderTagsInput({
      defaultValue: ["tag1"],
      editable: true,
      displayValue,
    });

    await user.dblClick(getTag("#tag1"));
    await user.type(await findEditInput(), "{Enter}");

    expect(onValueChange).toHaveBeenLastCalledWith(["tag1"]);
    await screen.findByText("#tag1");
    expect(getTags()).toEqual(["#tag1"]);
  });

  test("stores the edited text without the display text", async () => {
    const { user, onValueChange, getTags } = renderTagsInput({
      defaultValue: ["tag1"],
      editable: true,
      displayValue,
    });

    await user.dblClick(getTag("#tag1"));
    const editInput = await findEditInput();
    expect(editInput).toHaveValue("tag1");
    await user.clear(editInput);
    await user.type(editInput, "tag2{Enter}");

    await screen.findByText("#tag2");
    expect(getTags()).toEqual(["#tag2"]);
    expect(onValueChange).toHaveBeenLastCalledWith(["tag2"]);
  });

  test("restores the value when an edit is canceled", async () => {
    const { user, onValueChange, getTags } = renderTagsInput({
      defaultValue: ["tag1"],
      editable: true,
      displayValue,
    });

    await user.dblClick(getTag("#tag1"));
    await user.type(await findEditInput(), "x{Escape}");

    await screen.findByText("#tag1");
    expect(getTags()).toEqual(["#tag1"]);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("TagsInput clear", () => {
  test("keeps the tags when the field is read-only", async () => {
    const { user, onValueChange, getTags } = renderTagsInput({
      defaultValue: ["a", "b"],
      readOnly: true,
    });

    await user.click(screen.getByLabelText("Clear tags"));

    expect(getTags()).toEqual(["a", "b"]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("keeps the tags when the field is disabled", async () => {
    const { user, onValueChange, getTags } = renderTagsInput({
      defaultValue: ["a", "b"],
      disabled: true,
    });

    await user.click(screen.getByLabelText("Clear tags"));

    expect(getTags()).toEqual(["a", "b"]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("removes every tag when the field is editable", async () => {
    const { user, onValueChange, input, getTags } = renderTagsInput({
      defaultValue: ["a", "b"],
    });

    await user.click(screen.getByLabelText("Clear tags"));

    expect(getTags()).toEqual([]);
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    expect(input).toHaveFocus();
  });
});

describe("TagsInput with a disabled tag", () => {
  test("moves through the enabled tags with the arrow keys", async () => {
    const { user, input, getHighlightedTag } = renderTagsInput({
      defaultValue: ["a", "b", "c"],
      disabledTags: ["a"],
    });

    await user.click(input);
    await user.keyboard("{ArrowLeft}");
    expect(getHighlightedTag()).toBe("c");

    await user.keyboard("{ArrowLeft}");
    expect(getHighlightedTag()).toBe("b");

    await user.keyboard("{ArrowLeft}");
    expect(getHighlightedTag()).toBe("b");

    await user.keyboard("{ArrowRight}");
    expect(getHighlightedTag()).toBe("c");

    await user.keyboard("{ArrowRight}");
    expect(getHighlightedTag()).toBeNull();
  });

  test("skips a disabled tag between enabled ones", async () => {
    const { user, input, getHighlightedTag } = renderTagsInput({
      defaultValue: ["a", "b", "c"],
      disabledTags: ["b"],
    });

    await user.click(input);
    await user.keyboard("{ArrowLeft}");
    expect(getHighlightedTag()).toBe("c");

    await user.keyboard("{ArrowLeft}");
    expect(getHighlightedTag()).toBe("a");

    await user.keyboard("{ArrowRight}");
    expect(getHighlightedTag()).toBe("c");
  });

  test("wraps around the enabled tags when loop is set", async () => {
    const { user, input, getHighlightedTag } = renderTagsInput({
      defaultValue: ["a", "b", "c"],
      disabledTags: ["a"],
      loop: true,
    });

    await user.click(input);
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(getHighlightedTag()).toBe("b");

    await user.keyboard("{ArrowLeft}");
    expect(getHighlightedTag()).toBe("c");

    await user.keyboard("{ArrowRight}");
    expect(getHighlightedTag()).toBe("b");
  });

  test("goes to the first and last enabled tags with Home and End", async () => {
    const { user, input, getHighlightedTag } = renderTagsInput({
      defaultValue: ["a", "b", "c", "d"],
      disabledTags: ["a", "d"],
    });

    await user.click(input);
    await user.keyboard("{ArrowLeft}{Home}");
    expect(getHighlightedTag()).toBe("b");

    await user.keyboard("{End}");
    expect(getHighlightedTag()).toBe("c");
  });

  test("deletes only the enabled tags with Backspace", async () => {
    const { user, input, onValueChange, getTags, getHighlightedTag } =
      renderTagsInput({
        defaultValue: ["a", "b", "c"],
        disabledTags: ["a"],
      });

    await user.click(input);
    await user.keyboard("{Backspace}");
    expect(getHighlightedTag()).toBe("c");

    await user.keyboard("{Backspace}");
    expect(getTags()).toEqual(["a", "b"]);
    expect(getHighlightedTag()).toBe("b");

    await user.keyboard("{Backspace}");
    expect(getTags()).toEqual(["a"]);
    expect(getHighlightedTag()).toBeNull();

    await user.keyboard("{Backspace}{Backspace}{Backspace}");
    expect(getTags()).toEqual(["a"]);
    expect(onValueChange).toHaveBeenLastCalledWith(["a"]);
  });

  test("keeps a disabled tag that is clicked before Delete", async () => {
    const { user, input, onValueChange, getTags, getHighlightedTag } =
      renderTagsInput({
        defaultValue: ["a", "b", "c"],
        disabledTags: ["a"],
      });

    await user.click(getTag("a"));
    await user.keyboard("{Delete}");

    expect(getTags()).toEqual(["a", "b", "c"]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(getHighlightedTag()).toBeNull();
    expect(input).toHaveFocus();
  });
});
