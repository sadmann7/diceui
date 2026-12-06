import { RuleTester } from "oxlint/plugins-dev";

import { booleanDataAttribute } from "./boolean-data-attribute.ts";

const ruleTester = new RuleTester();

const falseMessage =
  'Pass `data-disabled={condition ? "" : undefined}` instead of a boolean expression; `data-disabled="false"` still matches `[data-disabled]` selectors.';

ruleTester.run("boolean-data-attribute", booleanDataAttribute, {
  valid: [
    { code: '<div data-disabled="" />', filename: "a.tsx" },
    { code: "<div data-disabled />", filename: "a.tsx" },
    {
      code: '<div data-disabled={disabled ? "" : undefined} />',
      filename: "a.tsx",
    },
    { code: "<div data-disabled={undefined} />", filename: "a.tsx" },
    {
      code: "<div data-disabled={disabled || undefined} />",
      filename: "a.tsx",
    },
    {
      code: "<div data-disabled={props.disabled || undefined} />",
      filename: "a.tsx",
    },
    {
      code: '<div data-disabled={props["data-disabled"]} />',
      filename: "a.tsx",
    },
    {
      code: '<div data-disabled={rest["data-disabled"] ?? undefined} />',
      filename: "a.tsx",
    },
    { code: "<div data-disabled={getDisabled()} />", filename: "a.tsx" },
    { code: "<div data-state={open} />", filename: "a.tsx" },
    {
      code: "useRender({ state: { disabled } });",
      filename: "a.tsx",
    },
  ],
  invalid: [
    {
      code: "<div data-disabled={disabled} />",
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: "<div data-disabled={context.disabled} />",
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: "<div data-disabled={!enabled} />",
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: '<div data-disabled={status === "off"} />',
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: '<div data-disabled={disabled && ""} />',
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: "<div data-disabled={disabled || readOnly} />",
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: "<div data-disabled={disabled ?? undefined} />",
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: "<div data-disabled={context.disabled!} />",
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: "<div data-disabled={disabled as boolean} />",
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: "<div data-disabled={Boolean(context.disabled)} />",
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: '<div data-disabled={disabled ? "" : false} />',
      filename: "a.tsx",
      errors: [falseMessage],
    },
    {
      code: 'useRender({ state: { disabled: disabled ? "" : undefined } });',
      filename: "a.tsx",
      errors: [
        'Pass a boolean for `useRender` `state.disabled` instead of `""`; Base UI drops empty-string state values and never renders `data-disabled`.',
      ],
    },
  ],
});
