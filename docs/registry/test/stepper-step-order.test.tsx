import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import * as BaseStepper from "@/registry/bases/base/ui/stepper";
import * as RadixStepper from "@/registry/bases/radix/ui/stepper";
import * as UiSdkStepper from "@/registry/bases/ui-sdk/ui/stepper";

describe.each([
  ["radix", RadixStepper],
  ["base", BaseStepper],
  ["ui-sdk", UiSdkStepper],
])(
  "Stepper (%s) step order",
  (
    _,
    {
      Stepper,
      StepperItem,
      StepperList,
      StepperNext,
      StepperTitle,
      StepperTrigger,
    },
  ) => {
    function renderStepper() {
      const onValueChange = vi.fn();
      const onValueComplete = vi.fn();
      const onValueAdd = vi.fn();
      const onValueRemove = vi.fn();

      function getStepper(firstStep: {
        completed?: boolean;
        disabled?: boolean;
      }) {
        return (
          <Stepper
            defaultValue="one"
            onValueChange={onValueChange}
            onValueComplete={onValueComplete}
            onValueAdd={onValueAdd}
            onValueRemove={onValueRemove}
          >
            <StepperList>
              {["one", "two", "three"].map((step) => (
                <StepperItem
                  key={step}
                  value={step}
                  {...(step === "one" ? firstStep : {})}
                >
                  <StepperTrigger>
                    <StepperTitle>{step}</StepperTitle>
                  </StepperTrigger>
                </StepperItem>
              ))}
            </StepperList>
            <StepperNext>Next</StepperNext>
          </Stepper>
        );
      }

      const result = render(getStepper({}));
      onValueAdd.mockClear();

      return {
        onValueChange,
        onValueComplete,
        onValueAdd,
        onValueRemove,
        rerender: (firstStep: Parameters<typeof getStepper>[0]) =>
          result.rerender(getStepper(firstStep)),
      };
    }

    test.each([
      ["completed", { completed: true }],
      ["disabled", { disabled: true }],
    ])("keeps the first step first once it is %s", async (_, firstStep) => {
      const { onValueChange, onValueAdd, onValueRemove, rerender } =
        renderStepper();

      rerender(firstStep);

      expect(onValueAdd).not.toHaveBeenCalled();
      expect(onValueRemove).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("button", { name: "Next" }));

      await waitFor(() =>
        expect(onValueChange).toHaveBeenCalledExactlyOnceWith("two"),
      );
    });

    test("reports a step that is completed and reopened", () => {
      const { onValueComplete, rerender } = renderStepper();

      rerender({ completed: true });
      expect(onValueComplete).toHaveBeenCalledExactlyOnceWith("one", true);

      rerender({ completed: false });
      expect(onValueComplete).toHaveBeenLastCalledWith("one", false);
    });
  },
);
