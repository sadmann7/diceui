import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { twMerge } from "tailwind-merge";
import { describe, expect, test } from "vitest";

import * as BaseKeyValue from "@/registry/bases/base/ui/key-value";
import * as RadixKeyValue from "@/registry/bases/radix/ui/key-value";
import * as UiSdkKeyValue from "@/registry/bases/ui-sdk/ui/key-value";
import { STYLES } from "@/registry/styles";
import { getRules } from "@/scripts/sync-styles.mts";

const STYLES_DIR = path.join(import.meta.dirname, "..", "styles");

describe.each([
  ["radix", RadixKeyValue],
  ["base", BaseKeyValue],
  ["ui-sdk", UiSdkKeyValue],
])(
  "KeyValueValueInput (%s)",
  (
    _,
    {
      KeyValue,
      KeyValueItem,
      KeyValueKeyInput,
      KeyValueList,
      KeyValueValueInput,
    },
  ) => {
    test("defaults to a single row and computes maxRows height from 1lh and padding", () => {
      render(
        <KeyValue>
          <KeyValueList>
            <KeyValueItem>
              <KeyValueKeyInput aria-label="Key" />
              <KeyValueValueInput aria-label="Value" maxRows={3} />
            </KeyValueItem>
          </KeyValueList>
        </KeyValue>,
      );

      const textarea = screen.getByLabelText("Value");
      expect(textarea).toHaveAttribute("rows", "1");
      expect(textarea).toHaveStyle({
        maxHeight:
          "calc(3 * 1lh + 2 * var(--key-value-py, var(--spacing, 0.25rem)) + 2px)",
      });
    });
  },
);

describe.each(STYLES.map((style) => style.name))(
  "KeyValueValueInput style-%s",
  (style) => {
    test("overrides textarea vertical padding and matches input height", () => {
      const styleRules = getRules(
        readFileSync(path.join(STYLES_DIR, `style-${style}.css`), "utf8"),
      );
      const shadcnRules = getRules(
        readFileSync(
          path.join(STYLES_DIR, "shadcn", `style-${style}.css`),
          "utf8",
        ),
      );

      const inputHeight = shadcnRules
        .get("cn-input")
        ?.match(/\bh-(\d+(?:\.\d+)?)\b/)?.[1];
      const textareaClasses = shadcnRules.get("cn-textarea") ?? "";
      const valueInputClasses =
        styleRules.get("cn-key-value-value-input") ?? "";
      const merged = twMerge(
        textareaClasses,
        "flex field-sizing-content min-h-16 w-full",
        valueInputClasses,
      );

      expect(inputHeight).toBeDefined();
      expect(merged).toContain(`min-h-${inputHeight}`);
      expect(merged).not.toMatch(/\bpy-[23]\b/);
      expect(merged).toContain("block");
      expect(merged).toContain("content-center");
    });
  },
);
