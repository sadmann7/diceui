import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import * as TagsInput from "../src/index";

function renderTagsInput({
  disabledTags = [],
  ...props
}: TagsInput.TagsInputRootProps & { disabledTags?: string[] } = {}) {
  render(
    <TagsInput.Root {...props}>
      {({ value }) => (
        <>
          {value.map((tag) => (
            <TagsInput.Item
              key={tag}
              value={tag}
              disabled={disabledTags.includes(tag)}
            >
              <svg data-testid={`${tag}-icon`} />
              <TagsInput.ItemText />
              <TagsInput.ItemDelete data-testid={`${tag}-delete`} />
            </TagsInput.Item>
          ))}
          <TagsInput.Input />
        </>
      )}
    </TagsInput.Root>,
  );

  return {
    user: userEvent.setup(),
    input: screen.getByRole("textbox"),
    getTags: () =>
      Array.from(
        document.querySelectorAll("[data-dice-collection-item]"),
        (tag) => tag.textContent,
      ),
    getHighlightedTag: () =>
      document.querySelector("[data-highlighted]")?.textContent ?? null,
  };
}

describe("TagsInput highlight", () => {
  test("wraps to the last tag after the first one is deleted with loop", async () => {
    const { user, input, getTags, getHighlightedTag } = renderTagsInput({
      defaultValue: ["a", "b", "c"],
      loop: true,
    });

    await user.click(input);
    await user.keyboard("{ArrowLeft}{Home}{Delete}");

    expect(getTags()).toEqual(["b", "c"]);
    expect(getHighlightedTag()).toBe("c");
  });

  test("clears the highlight after the only tag is deleted with loop", async () => {
    const { user, input, getTags, getHighlightedTag } = renderTagsInput({
      defaultValue: ["a"],
      loop: true,
    });

    await user.click(input);
    await user.keyboard("{ArrowLeft}{Delete}");
    expect(getTags()).toEqual([]);

    await user.type(input, "b{Enter}");
    expect(getHighlightedTag()).toBeNull();
  });

  test("clears the highlight when a disabled tag is tapped", async () => {
    const { user, input, getTags, getHighlightedTag } = renderTagsInput({
      defaultValue: ["a", "b", "c"],
      disabledTags: ["b"],
    });

    await user.click(input);
    await user.keyboard("{ArrowLeft}");
    expect(getHighlightedTag()).toBe("c");

    fireEvent.pointerDown(screen.getByText("b"), { pointerType: "touch" });
    fireEvent.click(screen.getByText("b"));
    expect(getHighlightedTag()).toBeNull();

    await user.keyboard("{Delete}");
    expect(getTags()).toEqual(["a", "b", "c"]);
  });

  test("doesn't open the editor on double-click when read-only", async () => {
    const { user } = renderTagsInput({
      defaultValue: ["a"],
      editable: true,
      readOnly: true,
    });

    await user.dblClick(screen.getByText("a"));
    await act(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );

    expect(document.querySelector("[data-editing]")).toBeNull();
  });

  test("highlights no tag after one is deleted by touch", async () => {
    const { user, input, getTags, getHighlightedTag } = renderTagsInput({
      defaultValue: ["a", "b", "c"],
    });

    const deleteButton = screen.getByTestId("a-delete");
    fireEvent.pointerDown(deleteButton, { pointerType: "touch" });
    fireEvent.click(deleteButton);

    expect(getTags()).toEqual(["b", "c"]);
    expect(getHighlightedTag()).toBeNull();
    expect(input).toHaveFocus();

    await user.keyboard("{Delete}");
    expect(getTags()).toEqual(["b", "c"]);
  });

  test("doesn't pass a click on a tag's delete button to its ancestors", async () => {
    const onClick = vi.fn();
    const onItemClick = vi.fn();
    render(
      <div onClick={onClick}>
        <TagsInput.Root defaultValue={["a"]}>
          {({ value }) =>
            value.map((tag) => (
              <TagsInput.Item key={tag} value={tag} onClick={onItemClick}>
                <TagsInput.ItemText />
                <TagsInput.ItemDelete data-testid="delete" />
              </TagsInput.Item>
            ))
          }
        </TagsInput.Root>
      </div>,
    );

    await userEvent.click(screen.getByTestId("delete"));

    expect(screen.queryByText("a")).toBeNull();
    expect(onItemClick).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
  });

  test("lets a draggable tag start a drag while the input has focus", () => {
    render(
      <TagsInput.Root defaultValue={["a"]}>
        <TagsInput.Item value="a" draggable data-testid="tag">
          <TagsInput.ItemText />
        </TagsInput.Item>
        <TagsInput.Input />
      </TagsInput.Root>,
    );
    screen.getByRole("textbox").focus();

    expect(fireEvent.mouseDown(screen.getByTestId("tag"))).toBe(true);
  });

  test.each([
    ["an icon in a tag", () => screen.getByTestId("a-icon")],
    ["the padding of a tag", () => screen.getByText("a").parentElement],
  ])("keeps the typed text when %s is pressed", async (_, getTarget) => {
    const { user, input } = renderTagsInput({
      defaultValue: ["a"],
      blurBehavior: "clear",
    });

    await user.type(input, "draft");
    await user.pointer({
      keys: "[MouseLeft>]",
      target: getTarget() ?? undefined,
    });

    expect(input).toHaveFocus();
    expect(input).toHaveValue("draft");
  });
});
