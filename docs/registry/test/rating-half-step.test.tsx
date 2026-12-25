import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseRating from "@/registry/bases/base/ui/rating";
import * as RadixRating from "@/registry/bases/radix/ui/rating";
import * as UiSdkRating from "@/registry/bases/ui-sdk/ui/rating";

const STAR_WIDTH = 20;

describe.each([
  ["radix", RadixRating],
  ["base", BaseRating],
  ["ui-sdk", UiSdkRating],
])("Rating (%s) half steps", (_, { Rating, RatingItem }) => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, STAR_WIDTH, STAR_WIDTH),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderRating(props: React.ComponentProps<typeof BaseRating.Rating>) {
    const onValueChange = vi.fn();
    render(
      <Rating step={0.5} onValueChange={onValueChange} {...props}>
        {[1, 2, 3, 4, 5].map((value) => (
          <RatingItem key={value} />
        ))}
      </Rating>,
    );
    return {
      user: userEvent.setup(),
      onValueChange,
      getStar: (value: number) =>
        screen.getByRole("radio", { name: new RegExp(`^${value} star`) }),
    };
  }

  test.each([
    { key: "Enter", dir: "ltr" as const, defaultValue: 5, star: 5 },
    { key: " ", dir: "ltr" as const, defaultValue: 5, star: 5 },
    { key: "Enter", dir: "ltr" as const, defaultValue: 4.5, star: 5 },
    { key: "Enter", dir: "rtl" as const, defaultValue: 5, star: 5 },
    { key: " ", dir: "rtl" as const, defaultValue: 4.5, star: 5 },
  ])(
    "keeps the value when $key is pressed on its star ($dir, $defaultValue)",
    async ({ key, star, ...props }) => {
      const { user, onValueChange, getStar } = renderRating(props);
      await user.tab();
      expect(getStar(star)).toHaveFocus();

      await user.keyboard(`{${key}}`);

      expect(onValueChange).not.toHaveBeenCalled();
    },
  );

  test.each([5, 4.5])(
    "clears a clearable rating of %s with Enter",
    async (defaultValue) => {
      const { user, onValueChange } = renderRating({
        defaultValue,
        clearable: true,
      });
      await user.tab();

      await user.keyboard("{Enter}");

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(0);
    },
  );

  test.each(["ltr", "rtl"] as const)(
    "selects the whole star with Enter on another star (%s)",
    async (dir) => {
      const { user, onValueChange, getStar } = renderRating({
        dir,
        defaultValue: 2.5,
      });
      act(() => getStar(5).focus());

      await user.keyboard("{Enter}");

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(5);
    },
  );

  test("selects the whole star with Enter in manual mode", async () => {
    const { user, onValueChange, getStar } = renderRating({
      defaultValue: 2.5,
      activationMode: "manual",
    });
    act(() => getStar(4).focus());

    await user.keyboard("{Enter}");

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(4);
  });

  test.each([
    { dir: "ltr" as const, clientX: 2, value: 3.5 },
    { dir: "ltr" as const, clientX: STAR_WIDTH - 2, value: 4 },
    { dir: "rtl" as const, clientX: 2, value: 4 },
    { dir: "rtl" as const, clientX: STAR_WIDTH - 2, value: 3.5 },
  ])(
    "still picks a half by where the pointer clicks ($dir, $clientX)",
    ({ dir, clientX, value }) => {
      const { onValueChange, getStar } = renderRating({ dir });

      fireEvent.click(getStar(4), { clientX, detail: 1 });

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(value);
    },
  );
});
