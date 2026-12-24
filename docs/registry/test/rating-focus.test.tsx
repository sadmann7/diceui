import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, test, vi } from "vitest";

import * as BaseRating from "@/registry/bases/base/ui/rating";
import * as RadixRating from "@/registry/bases/radix/ui/rating";
import * as UiSdkRating from "@/registry/bases/ui-sdk/ui/rating";

describe.each([
  ["radix", RadixRating],
  ["base", BaseRating],
  ["ui-sdk", UiSdkRating],
])("Rating (%s) focus", (_, { Rating, RatingItem }) => {
  function renderRating(props: React.ComponentProps<typeof BaseRating.Rating>) {
    const onValueChange = vi.fn();
    render(
      <>
        <button>Before</button>
        <Rating onValueChange={onValueChange} {...props}>
          {[1, 2, 3, 4, 5].map((value) => (
            <RatingItem key={value} />
          ))}
        </Rating>
        <button>After</button>
      </>,
    );
    return {
      user: userEvent.setup(),
      onValueChange,
      getStar: (value: number) =>
        screen.getByRole("radio", { name: new RegExp(`^${value} star`) }),
      getValue: () =>
        screen
          .getAllByRole("radio")
          .filter((star) => star.dataset.state === "full").length,
    };
  }

  test.each([
    { defaultValue: 0, star: 1 },
    { defaultValue: 3, star: 3 },
    { defaultValue: 3, clearable: true, star: 3 },
    { defaultValue: 2.5, step: 0.5 as const, star: 3 },
    { defaultValue: 3, clearable: true, readOnly: true, star: 3 },
    { defaultValue: 3, activationMode: "manual" as const, star: 3 },
  ])("tabs in and out without a change (%j)", async ({ star, ...props }) => {
    const { user, onValueChange, getStar } = renderRating(props);

    await user.tab();
    await user.tab();
    expect(getStar(star)).toHaveFocus();

    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();

    await user.tab({ shift: true });
    expect(getStar(star)).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("keeps the value when focus returns to a selected star", async () => {
    const { user, onValueChange, getStar } = renderRating({ clearable: true });
    await user.click(getStar(3));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(3);

    act(() => getStar(3).blur());
    act(() => getStar(3).focus());

    expect(onValueChange).toHaveBeenCalledOnce();
  });

  test("changes the value with the arrow keys, Home and End", async () => {
    const { user, getStar, getValue } = renderRating({
      defaultValue: 3,
      clearable: true,
    });
    await user.tab();
    await user.tab();

    for (const [key, value] of [
      ["ArrowRight", 4],
      ["ArrowLeft", 3],
      ["ArrowDown", 3],
      ["Home", 1],
      ["ArrowLeft", 1],
      ["End", 5],
      ["ArrowRight", 5],
    ] as const) {
      await user.keyboard(`{${key}}`);
      expect(getValue()).toBe(value);
      expect(getStar(value)).toHaveFocus();
    }
  });

  test("skips disabled stars and selects the next one", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Rating defaultValue={1} onValueChange={onValueChange}>
        <RatingItem />
        <RatingItem disabled />
        <RatingItem />
      </Rating>,
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(3);
  });

  test("steps by half stars down to a whole star without clearing", async () => {
    const { user, onValueChange, getStar } = renderRating({
      defaultValue: 3.5,
      step: 0.5,
      clearable: true,
    });
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowLeft}");

    expect(getStar(3)).toHaveFocus();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(3);
  });

  test.each(["Enter", " "])(
    "selects and clears the focused star with %j",
    async (key) => {
      const { user, getValue } = renderRating({ clearable: true });
      await user.tab();
      await user.tab();

      await user.keyboard(`{${key}}`);
      expect(getValue()).toBe(1);

      await user.keyboard(`{${key}}`);
      expect(getValue()).toBe(0);
    },
  );

  test("only moves focus with the arrow keys in manual mode", async () => {
    const { user, onValueChange, getStar } = renderRating({
      defaultValue: 3,
      activationMode: "manual",
    });
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(getStar(4)).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();

    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(4);
  });

  test("doesn't change a read-only rating with the arrow keys", async () => {
    const { user, onValueChange, getStar } = renderRating({
      defaultValue: 3,
      readOnly: true,
    });
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowRight}");

    expect(getStar(4)).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test("selects and clears by clicking", async () => {
    const { user, getStar, getValue } = renderRating({ clearable: true });

    await user.click(getStar(4));
    expect(getValue()).toBe(4);

    await user.click(getStar(4));
    await user.unhover(getStar(4));
    expect(getValue()).toBe(0);
  });
});
