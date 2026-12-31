"use client";

import type { SelectProps } from "@ui-sdk/react/select";

import { clamp } from "@base-ui/utils/clamp";
import { NOOP } from "@base-ui/utils/empty";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  mergeProps,
  renderElement,
  type RenderProp,
} from "@ui-sdk/react/primitive";
import {
  SliderControl,
  Slider as SliderPrimitive,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

import { VisuallyHiddenInput } from "@/registry/bases/ui-sdk/components/visually-hidden-input";
import { Button } from "@/registry/bases/ui-sdk/ui/button";
import { useDirection } from "@/registry/bases/ui-sdk/ui/direction";
import { Input } from "@/registry/bases/ui-sdk/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/bases/ui-sdk/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/bases/ui-sdk/ui/select";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "ColorPicker";
const ROOT_IMPL_NAME = "ColorPickerImpl";
const TRIGGER_NAME = "ColorPickerTrigger";
const CONTENT_NAME = "ColorPickerContent";
const AREA_NAME = "ColorPickerArea";
const HUE_SLIDER_NAME = "ColorPickerHueSlider";
const ALPHA_SLIDER_NAME = "ColorPickerAlphaSlider";
const SWATCH_NAME = "ColorPickerSwatch";
const EYE_DROPPER_NAME = "ColorPickerEyeDropper";
const FORMAT_SELECT_NAME = "ColorPickerFormatSelect";
const INPUT_NAME = "ColorPickerInput";

const colorFormats = ["hex", "rgb", "hsl", "hsb"] as const;

const formatItems = colorFormats.map((format) => ({
  value: format,
  label: format.toUpperCase(),
}));

interface DivProps extends React.ComponentProps<"div"> {
  render?: RenderProp;
}

function renderWithSlot<State>(
  slot: string,
  render: RenderProp<State> | undefined,
  defaultRender: React.ReactElement<Record<string, unknown>>,
) {
  return (props: Record<string, unknown>, state: State) => {
    const slotProps = { ...props, "data-slot": slot };
    if (typeof render === "function") return render(slotProps, state);
    const element = render ?? defaultRender;
    return React.cloneElement(element, mergeProps(slotProps, element.props));
  };
}

type RootElement = HTMLDivElement;
type AreaElement = HTMLDivElement;
type InputElement = HTMLInputElement;

type PopoverChangeEventDetails = Parameters<
  NonNullable<React.ComponentProps<typeof Popover>["onOpenChange"]>
>[1];

type ColorFormat = (typeof colorFormats)[number];

/**
 * @see https://gist.github.com/bkrmendy/f4582173f50fab209ddfef1377ab31e3
 */
interface EyeDropper {
  open: (options?: { signal?: AbortSignal }) => Promise<{ sRGBHex: string }>;
}

declare global {
  interface Window {
    EyeDropper?: {
      new (): EyeDropper;
    };
  }
}

interface ColorValue {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface HSVColorValue {
  h: number;
  s: number;
  v: number;
  a: number;
}

// Two decimals when they give back the same byte, else three, as CSS does.
function hexToAlpha(hex: string) {
  const byte = Number.parseInt(hex, 16);
  const alpha = Math.round((byte / 255) * 100) / 100;
  return Math.round(alpha * 255) === byte
    ? alpha
    : Math.round((byte / 255) * 1000) / 1000;
}

function hexToRgb(hex: string, alpha?: number): ColorValue {
  const digits = hex.replace(/^#/, "");
  const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})?$/i.exec(
    digits.length < 6 ? digits.replace(/./g, "$&$&") : digits,
  );
  return result
    ? {
        r: Number.parseInt(result[1] ?? "0", 16),
        g: Number.parseInt(result[2] ?? "0", 16),
        b: Number.parseInt(result[3] ?? "0", 16),
        a: alpha ?? (result[4] ? hexToAlpha(result[4]) : 1),
      }
    : { r: 0, g: 0, b: 0, a: alpha ?? 1 };
}

function toHex(n: number) {
  const hex = Math.round(n).toString(16);
  return hex.length === 1 ? `0${hex}` : hex;
}

function rgbToHex(color: ColorValue): string {
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

function rgbaToHex(color: ColorValue): string {
  return color.a < 1
    ? `${rgbToHex(color)}${toHex(color.a * 255)}`
    : rgbToHex(color);
}

function rgbToHsv(color: ColorValue): HSVColorValue {
  const r = color.r / 255;
  const g = color.g / 255;
  const b = color.b / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;

  let h = 0;
  if (diff !== 0) {
    switch (max) {
      case r:
        h = ((g - b) / diff) % 6;
        break;
      case g:
        h = (b - r) / diff + 2;
        break;
      case b:
        h = (r - g) / diff + 4;
        break;
    }
  }
  h = Math.round(h * 60);
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : diff / max;
  const v = max;

  return {
    h,
    s: Math.round(s * 100),
    v: Math.round(v * 100),
    a: color.a,
  };
}

function hsvToRgb(hsv: HSVColorValue): ColorValue {
  const h = hsv.h / 360;
  const s = hsv.s / 100;
  const v = hsv.v / 100;

  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);

  let r: number;
  let g: number;
  let b: number;

  switch (i % 6) {
    case 0: {
      r = v;
      g = t;
      b = p;
      break;
    }
    case 1: {
      r = q;
      g = v;
      b = p;
      break;
    }
    case 2: {
      r = p;
      g = v;
      b = t;
      break;
    }
    case 3: {
      r = p;
      g = q;
      b = v;
      break;
    }
    case 4: {
      r = t;
      g = p;
      b = v;
      break;
    }
    case 5: {
      r = v;
      g = p;
      b = q;
      break;
    }
    default: {
      r = 0;
      g = 0;
      b = 0;
    }
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
    a: hsv.a,
  };
}

function colorToString(color: ColorValue, format: ColorFormat = "hex"): string {
  switch (format) {
    case "hex":
      return rgbaToHex(color);
    case "rgb":
      return color.a < 1
        ? `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`
        : `rgb(${color.r}, ${color.g}, ${color.b})`;
    case "hsl": {
      const hsl = rgbToHsl(color);
      return color.a < 1
        ? `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${color.a})`
        : `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
    }
    case "hsb": {
      const hsv = rgbToHsv(color);
      return color.a < 1
        ? `hsba(${hsv.h}, ${hsv.s}%, ${hsv.v}%, ${color.a})`
        : `hsb(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`;
    }
    default:
      return rgbaToHex(color);
  }
}

function rgbToHsl(color: ColorValue) {
  const r = color.r / 255;
  const g = color.g / 255;
  const b = color.b / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;
  const sum = max + min;

  const l = sum / 2;

  let h = 0;
  let s = 0;

  if (diff !== 0) {
    s = l > 0.5 ? diff / (2 - sum) : diff / sum;

    if (max === r) {
      h = (g - b) / diff + (g < b ? 6 : 0);
    } else if (max === g) {
      h = (b - r) / diff + 2;
    } else if (max === b) {
      h = (r - g) / diff + 4;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(
  hsl: { h: number; s: number; l: number },
  alpha = 1,
): ColorValue {
  const h = (hsl.h % 360) / 360;
  const s = hsl.s / 100;
  const l = hsl.l / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 1 / 6) {
    r = c;
    g = x;
    b = 0;
  } else if (h >= 1 / 6 && h < 2 / 6) {
    r = x;
    g = c;
    b = 0;
  } else if (h >= 2 / 6 && h < 3 / 6) {
    r = 0;
    g = c;
    b = x;
  } else if (h >= 3 / 6 && h < 4 / 6) {
    r = 0;
    g = x;
    b = c;
  } else if (h >= 4 / 6 && h < 5 / 6) {
    r = x;
    g = 0;
    b = c;
  } else if (h >= 5 / 6 && h < 1) {
    r = c;
    g = 0;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
    a: alpha,
  };
}

function parseColorString(value: string): ColorValue | null {
  const trimmed = value.trim();

  if (trimmed.startsWith("#")) {
    const hexMatch = trimmed.match(
      /^#([a-fA-F0-9]{3,4}|[a-fA-F0-9]{6}|[a-fA-F0-9]{8})$/,
    );
    if (hexMatch) {
      return hexToRgb(trimmed);
    }
  }

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)$/,
  );
  if (rgbMatch) {
    return {
      r: Number.parseInt(rgbMatch[1] ?? "0", 10),
      g: Number.parseInt(rgbMatch[2] ?? "0", 10),
      b: Number.parseInt(rgbMatch[3] ?? "0", 10),
      a: rgbMatch[4] ? Number.parseFloat(rgbMatch[4]) : 1,
    };
  }

  const hslMatch = trimmed.match(
    /^hsla?\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([\d.]+))?\s*\)$/,
  );
  if (hslMatch) {
    const h = Number.parseInt(hslMatch[1] ?? "0", 10) % 360;
    const s = Number.parseInt(hslMatch[2] ?? "0", 10) / 100;
    const l = Number.parseInt(hslMatch[3] ?? "0", 10) / 100;
    const a = hslMatch[4] ? Number.parseFloat(hslMatch[4]) : 1;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;

    let r = 0;
    let g = 0;
    let b = 0;

    if (h >= 0 && h < 60) {
      r = c;
      g = x;
      b = 0;
    } else if (h >= 60 && h < 120) {
      r = x;
      g = c;
      b = 0;
    } else if (h >= 120 && h < 180) {
      r = 0;
      g = c;
      b = x;
    } else if (h >= 180 && h < 240) {
      r = 0;
      g = x;
      b = c;
    } else if (h >= 240 && h < 300) {
      r = x;
      g = 0;
      b = c;
    } else if (h >= 300 && h < 360) {
      r = c;
      g = 0;
      b = x;
    }

    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255),
      a,
    };
  }

  const hsbMatch = trimmed.match(
    /^hsba?\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([\d.]+))?\s*\)$/,
  );
  if (hsbMatch) {
    const h = Number.parseInt(hsbMatch[1] ?? "0", 10);
    const s = Number.parseInt(hsbMatch[2] ?? "0", 10);
    const v = Number.parseInt(hsbMatch[3] ?? "0", 10);
    const a = hsbMatch[4] ? Number.parseFloat(hsbMatch[4]) : 1;

    return hsvToRgb({ h, s, v, a });
  }

  return null;
}

function parseColorValue(value: string): ColorValue {
  return parseColorString(value) ?? hexToRgb(value);
}

function isSameColor(color: ColorValue, other: ColorValue) {
  return (
    color.r === other.r &&
    color.g === other.g &&
    color.b === other.b &&
    color.a === other.a
  );
}

type Direction = "ltr" | "rtl";

interface ColorPickerState {
  color: ColorValue;
  hsv: HSVColorValue;
  open: boolean;
  format: ColorFormat;
  resetCount: number;
}

interface ColorPickerStoreContext {
  isValueControlled: boolean;
  isOpenControlled: boolean;
  isFormatControlled: boolean;
  onValueChange: (value: string) => void;
  onOpenChange: (
    open: boolean,
    eventDetails?: PopoverChangeEventDetails,
  ) => void;
  onFormatChange: (format: ColorFormat) => void;
  readOnly: boolean;
}

const selectors = {
  color: (state: ColorPickerState) => state.color,
  hex: (state: ColorPickerState) => rgbaToHex(state.color),
  hsv: (state: ColorPickerState) => state.hsv,
  open: (state: ColorPickerState) => state.open,
  format: (state: ColorPickerState) => state.format,
  resetCount: (state: ColorPickerState) => state.resetCount,
};

type ColorPickerStore = ReturnType<typeof createColorPickerStore>;

function createColorPickerStore(state: ColorPickerState) {
  const store = new ReactStore<
    ColorPickerState,
    ColorPickerStoreContext,
    typeof selectors
  >(
    state,
    {
      isValueControlled: false,
      isOpenControlled: false,
      isFormatControlled: false,
      onValueChange: NOOP,
      onOpenChange: NOOP,
      onFormatChange: NOOP,
      readOnly: false,
    },
    selectors,
  );

  const { color: initialColor, hsv: initialHsv } = state;
  let controlledValue: string | undefined;
  let pendingHsv: HSVColorValue | null = null;

  function setContext(context: Partial<ColorPickerStoreContext>) {
    Object.assign(store.context, context);
  }

  function syncValue(value: string) {
    controlledValue = value;
    const color = parseColorValue(value);
    if (isSameColor(color, store.state.color)) return;
    const hsv =
      pendingHsv && isSameColor(hsvToRgb(pendingHsv), color)
        ? pendingHsv
        : rgbToHsv(color);
    pendingHsv = null;
    store.update({ color, hsv });
  }

  function updateColor(color: ColorValue, hsv: HSVColorValue) {
    const { state, context } = store;
    if (!isSameColor(state.color, color)) {
      context.onValueChange(colorToString(color, state.format));
    }
    // Changes a controlled value can't express, like the hue of black, stay local.
    if (
      context.isValueControlled &&
      controlledValue !== undefined &&
      !isSameColor(parseColorValue(controlledValue), color)
    ) {
      pendingHsv = hsv;
      return;
    }
    store.update({ color, hsv });
  }

  function setColor(color: ColorValue, hsv: HSVColorValue) {
    if (!store.context.readOnly) updateColor(color, hsv);
  }

  function resetColor() {
    updateColor(initialColor, initialHsv);
    store.set("resetCount", store.state.resetCount + 1);
  }

  function setOpen(open: boolean, eventDetails?: PopoverChangeEventDetails) {
    if (store.state.open === open) return;
    store.context.onOpenChange(open, eventDetails);
    if (!store.context.isOpenControlled) store.set("open", open);
  }

  function setFormat(format: ColorFormat) {
    if (store.state.format === format) return;
    store.context.onFormatChange(format);
    if (!store.context.isFormatControlled) store.set("format", format);
  }

  return Object.assign(store, {
    setContext,
    syncValue,
    setColor,
    resetColor,
    setOpen,
    setFormat,
  });
}

const StoreContext = React.createContext<ColorPickerStore | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useColorPicker<U>(selector: (state: ColorPickerState) => U): U {
  const store = useStoreContext("useColorPicker");
  return useStore(store, selector);
}

interface ColorPickerContextValue {
  dir: Direction;
  disabled?: boolean;
  inline?: boolean;
  readOnly?: boolean;
  required?: boolean;
}

const ColorPickerContext = React.createContext<ColorPickerContextValue | null>(
  null,
);

function useColorPickerContext(consumerName: string) {
  const context = React.useContext(ColorPickerContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface ColorPickerProps
  extends
    Omit<DivProps, "onValueChange">,
    Pick<
      React.ComponentProps<typeof Popover>,
      "defaultOpen" | "open" | "modal"
    > {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onOpenChange?: (
    open: boolean,
    eventDetails?: PopoverChangeEventDetails,
  ) => void;
  dir?: Direction;
  format?: ColorFormat;
  defaultFormat?: ColorFormat;
  onFormatChange?: (format: ColorFormat) => void;
  name?: string;
  disabled?: boolean;
  inline?: boolean;
  readOnly?: boolean;
  required?: boolean;
}

function ColorPicker({
  value: valueProp,
  defaultValue = "#000000",
  onValueChange,
  format: formatProp,
  defaultFormat = "hex",
  onFormatChange,
  defaultOpen,
  open: openProp,
  onOpenChange,
  name,
  disabled,
  inline,
  readOnly,
  required,
  ...props
}: ColorPickerProps) {
  const [store] = React.useState(() => {
    const color = parseColorValue(valueProp ?? defaultValue);

    return createColorPickerStore({
      color,
      hsv: rgbToHsv(color),
      open: openProp ?? defaultOpen ?? false,
      format: formatProp ?? defaultFormat,
      resetCount: 0,
    });
  });

  const isValueControlled = valueProp !== undefined;
  const isOpenControlled = openProp !== undefined;
  const isFormatControlled = formatProp !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isValueControlled,
      isOpenControlled,
      isFormatControlled,
      onValueChange: onValueChange ?? NOOP,
      onOpenChange: onOpenChange ?? NOOP,
      onFormatChange: onFormatChange ?? NOOP,
      readOnly: !!readOnly,
    });
  });

  useIsoLayoutEffect(() => {
    if (valueProp === undefined) return;
    store.syncValue(valueProp);
  }, [store, valueProp]);

  useIsoLayoutEffect(() => {
    if (openProp === undefined) return;
    store.set("open", openProp);
  }, [store, openProp]);

  useIsoLayoutEffect(() => {
    if (formatProp === undefined) return;
    store.set("format", formatProp);
  }, [store, formatProp]);

  return (
    <StoreContext.Provider value={store}>
      <ColorPickerImpl
        {...props}
        defaultOpen={defaultOpen}
        name={name}
        disabled={disabled}
        inline={inline}
        readOnly={readOnly}
        required={required}
      />
    </StoreContext.Provider>
  );
}

interface ColorPickerImplProps extends Omit<
  ColorPickerProps,
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "open"
  | "onOpenChange"
  | "format"
  | "defaultFormat"
  | "onFormatChange"
> {}

function ColorPickerImpl({
  dir: dirProp,
  defaultOpen,
  name,
  ref,
  render,
  disabled,
  inline,
  modal,
  readOnly,
  required,
  ...props
}: ColorPickerImplProps) {
  const store = useStoreContext(ROOT_IMPL_NAME);

  const contextDir = useDirection();
  const dir = dirProp ?? contextDir;

  const [formTrigger, setFormTrigger] = React.useState<RootElement | null>(
    null,
  );
  const composedRef = useMergedRefs(ref, (node) => setFormTrigger(node));
  const isFormControl = formTrigger ? !!formTrigger.closest("form") : true;

  const contextValue = React.useMemo<ColorPickerContextValue>(
    () => ({
      dir,
      disabled,
      inline,
      readOnly,
      required,
    }),
    [dir, disabled, inline, readOnly, required],
  );

  const value = useStore(store, selectors.hex);
  const open = useStore(store, selectors.open);

  const element = renderElement(
    "div",
    mergeProps({ ref: composedRef, "data-slot": "color-picker" }, props),
    render,
  );

  if (inline) {
    return (
      <ColorPickerContext.Provider value={contextValue}>
        {element}
        {isFormControl && (
          <VisuallyHiddenInput
            type="hidden"
            control={formTrigger}
            name={name}
            value={value}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            onReset={store.resetColor}
          />
        )}
      </ColorPickerContext.Provider>
    );
  }

  return (
    <ColorPickerContext.Provider value={contextValue}>
      <Popover
        defaultOpen={defaultOpen}
        open={open}
        onOpenChange={(open, eventDetails) => store.setOpen(open, eventDetails)}
        modal={modal}
      >
        {element}
        {isFormControl && (
          <VisuallyHiddenInput
            type="hidden"
            control={formTrigger}
            name={name}
            value={value}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            onReset={store.resetColor}
          />
        )}
      </Popover>
    </ColorPickerContext.Provider>
  );
}

function ColorPickerTrigger({
  disabled,
  render,
  ...props
}: React.ComponentProps<typeof PopoverTrigger>) {
  const context = useColorPickerContext(TRIGGER_NAME);

  const isDisabled = disabled || context.disabled;

  return (
    <PopoverTrigger
      disabled={isDisabled}
      {...props}
      render={renderWithSlot(
        "color-picker-trigger",
        render,
        <Button
          render={renderWithSlot("color-picker-trigger", undefined, <button />)}
        />,
      )}
    />
  );
}

function ColorPickerContent({
  className,
  children,
  style,
  render,
  onKeyDown,
  ...props
}: React.ComponentProps<typeof PopoverContent>) {
  const context = useColorPickerContext(CONTENT_NAME);

  if (context.inline) {
    return (
      <div
        data-slot="color-picker-content"
        onKeyDown={onKeyDown}
        {...props}
        style={typeof style === "function" ? undefined : style}
        className={cn("cn-color-picker-content", className)}
      >
        {typeof children === "function" ? null : children}
      </div>
    );
  }

  return (
    <PopoverContent
      {...props}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        // The popup stays inside any surrounding form, so Enter in its inputs would submit it.
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
        }
      }}
      style={style}
      render={renderWithSlot("color-picker-content", render, <div />)}
      className={cn("cn-color-picker-content-2", className)}
    >
      {children}
    </PopoverContent>
  );
}

function ColorPickerArea({
  onPointerDown: onPointerDownProp,
  onPointerMove: onPointerMoveProp,
  onPointerUp: onPointerUpProp,
  className,
  ref,
  render,
  children: _children,
  ...props
}: DivProps) {
  const context = useColorPickerContext(AREA_NAME);
  const store = useStoreContext(AREA_NAME);

  const hsv = useStore(store, selectors.hsv);

  const isDraggingRef = React.useRef(false);
  const areaRef = React.useRef<HTMLDivElement>(null);
  const composedRef = useMergedRefs(ref, areaRef);

  const updateColorFromPosition = React.useCallback(
    (clientX: number, clientY: number) => {
      if (!areaRef.current) return;

      const rect = areaRef.current.getBoundingClientRect();
      const x = clamp((clientX - rect.left) / rect.width, 0, 1);
      const y = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);

      const newHsv: HSVColorValue = {
        h: hsv?.h ?? 0,
        s: Math.round(x * 100),
        v: Math.round(y * 100),
        a: hsv?.a ?? 1,
      };

      store.setColor(hsvToRgb(newHsv), newHsv);
    },
    [hsv, store],
  );

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<AreaElement>) => {
      if (context.disabled) return;
      onPointerDownProp?.(event);
      if (event.defaultPrevented) return;

      isDraggingRef.current = true;
      areaRef.current?.setPointerCapture(event.pointerId);
      updateColorFromPosition(event.clientX, event.clientY);
    },
    [context.disabled, updateColorFromPosition, onPointerDownProp],
  );

  const onPointerMove = React.useCallback(
    (event: React.PointerEvent<AreaElement>) => {
      onPointerMoveProp?.(event);
      if (event.defaultPrevented) return;

      if (isDraggingRef.current) {
        updateColorFromPosition(event.clientX, event.clientY);
      }
    },
    [updateColorFromPosition, onPointerMoveProp],
  );

  const onPointerUp = React.useCallback(
    (event: React.PointerEvent<AreaElement>) => {
      onPointerUpProp?.(event);
      if (event.defaultPrevented) return;

      isDraggingRef.current = false;
      areaRef.current?.releasePointerCapture(event.pointerId);
    },
    [onPointerUpProp],
  );

  const hue = hsv?.h ?? 0;
  const backgroundHue = hsvToRgb({ h: hue, s: 100, v: 100, a: 1 });

  return renderElement(
    "div",
    {
      ...mergeProps(
        {
          ref: composedRef,
          "data-slot": "color-picker-area",
          className: cn(
            "cn-color-picker-area",
            context.disabled && "pointer-events-none opacity-50",
            className,
          ),
          children: (
            <>
              <div className="cn-color-picker-area-2">
                <div
                  className="cn-color-picker-area-3"
                  style={{
                    backgroundColor: `rgb(${backgroundHue.r}, ${backgroundHue.g}, ${backgroundHue.b})`,
                  }}
                />
                <div
                  className="cn-color-picker-area-4"
                  style={{
                    background: "linear-gradient(to right, #fff, transparent)",
                  }}
                />
                <div
                  className="cn-color-picker-area-5"
                  style={{
                    background: "linear-gradient(to bottom, transparent, #000)",
                  }}
                />
              </div>
              <div
                className="cn-color-picker-area-6"
                style={{
                  left: `${hsv?.s ?? 0}%`,
                  top: `${100 - (hsv?.v ?? 0)}%`,
                }}
              />
            </>
          ),
        },
        props,
      ),
      onPointerDown,
      onPointerMove,
      onPointerUp,
    },
    render,
  );
}

function ColorPickerHueSlider({
  className,
  render,
  onValueChange: onValueChangeProp,
  ...props
}: React.ComponentProps<typeof SliderPrimitive>) {
  const context = useColorPickerContext(HUE_SLIDER_NAME);
  const store = useStoreContext(HUE_SLIDER_NAME);

  const hsv = useStore(store, selectors.hsv);

  const onValueChange = React.useCallback<
    NonNullable<React.ComponentProps<typeof SliderPrimitive>["onValueChange"]>
  >(
    (value, details) => {
      onValueChangeProp?.(value, details);
      if (details.canceled) return;

      const values = Array.isArray(value) ? value : [value];
      const newHsv: HSVColorValue = {
        h: values[0] ?? 0,
        s: hsv?.s ?? 0,
        v: hsv?.v ?? 0,
        a: hsv?.a ?? 1,
      };
      store.setColor(hsvToRgb(newHsv), newHsv);
    },
    [hsv, store, onValueChangeProp],
  );

  return (
    <SliderPrimitive
      {...props}
      render={renderWithSlot("color-picker-hue-slider", render, <div />)}
      max={360}
      step={1}
      className={cn("cn-color-picker-hue-slider", className)}
      value={[hsv?.h ?? 0]}
      onValueChange={onValueChange}
      disabled={context.disabled}
    >
      <SliderControl className="cn-color-picker-hue-slider-2">
        <SliderTrack className="cn-color-picker-hue-slider-3" />
        <SliderThumb className="cn-color-picker-hue-slider-4" />
      </SliderControl>
    </SliderPrimitive>
  );
}

function ColorPickerAlphaSlider({
  className,
  render,
  onValueChange: onValueChangeProp,
  ...props
}: React.ComponentProps<typeof SliderPrimitive>) {
  const context = useColorPickerContext(ALPHA_SLIDER_NAME);
  const store = useStoreContext(ALPHA_SLIDER_NAME);

  const color = useStore(store, selectors.color);
  const hsv = useStore(store, selectors.hsv);

  const onValueChange = React.useCallback<
    NonNullable<React.ComponentProps<typeof SliderPrimitive>["onValueChange"]>
  >(
    (value, details) => {
      onValueChangeProp?.(value, details);
      if (details.canceled) return;

      const values = Array.isArray(value) ? value : [value];
      const alpha = (values[0] ?? 0) / 100;
      const newColor = { ...color, a: alpha };
      const newHsv = { ...hsv, a: alpha };
      store.setColor(newColor, newHsv);
    },
    [color, hsv, store, onValueChangeProp],
  );

  const gradientColor = `rgb(${color?.r ?? 0}, ${color?.g ?? 0}, ${color?.b ?? 0})`;

  return (
    <SliderPrimitive
      {...props}
      render={renderWithSlot("color-picker-alpha-slider", render, <div />)}
      max={100}
      step={1}
      disabled={context.disabled}
      className={cn("cn-color-picker-alpha-slider", className)}
      value={[Math.round((color?.a ?? 1) * 100)]}
      onValueChange={onValueChange}
    >
      <SliderControl className="cn-color-picker-alpha-slider-2">
        <SliderTrack
          className="cn-color-picker-alpha-slider-3"
          style={{
            background:
              "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)",
            backgroundSize: "8px 8px",
            backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px",
          }}
        >
          <div
            className="cn-color-picker-alpha-slider-4"
            style={{
              background: `linear-gradient(to right, transparent, ${gradientColor})`,
            }}
          />
        </SliderTrack>
        <SliderThumb className="cn-color-picker-alpha-slider-5" />
      </SliderControl>
    </SliderPrimitive>
  );
}

function ColorPickerSwatch({ className, render, ...props }: DivProps) {
  const context = useColorPickerContext(SWATCH_NAME);
  const store = useStoreContext(SWATCH_NAME);

  const color = useStore(store, selectors.color);
  const format = useStore(store, selectors.format);

  const backgroundStyle = React.useMemo(() => {
    if (!color) {
      return {
        background:
          "linear-gradient(to bottom right, transparent calc(50% - 1px), hsl(var(--destructive)) calc(50% - 1px) calc(50% + 1px), transparent calc(50% + 1px)) no-repeat",
      };
    }

    const colorString = `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`;

    if (color.a < 1) {
      return {
        background: `linear-gradient(${colorString}, ${colorString}), repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 0% 50% / 8px 8px`,
      };
    }

    return {
      backgroundColor: colorString,
    };
  }, [color]);

  const ariaLabel = !color
    ? "No color selected"
    : `Current color: ${colorToString(color, format)}`;

  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "color-picker-swatch",
        role: "img",
        "aria-label": ariaLabel,
        className: cn(
          "cn-color-picker-swatch",
          context.disabled && "opacity-50",
          className,
        ),
        style: {
          ...backgroundStyle,
          forcedColorAdjust: "none",
        },
      },
      props,
    ),
    render,
  );
}

function subscribeToEyeDropper() {
  return () => {};
}

function getEyeDropperSnapshot() {
  return !!window.EyeDropper;
}

function getEyeDropperServerSnapshot() {
  return false;
}

function ColorPickerEyeDropper({
  render,
  size: sizeProp,
  children,
  disabled,
  onClick: onClickProp,
  ...props
}: React.ComponentProps<typeof Button>) {
  const context = useColorPickerContext(EYE_DROPPER_NAME);
  const store = useStoreContext(EYE_DROPPER_NAME);

  const color = useStore(store, selectors.color);

  const isDisabled = disabled || context.disabled;

  const onEyeDropper = React.useCallback<
    NonNullable<React.ComponentProps<typeof Button>["onClick"]>
  >(
    (event, details) => {
      onClickProp?.(event, details);
      if (event.defaultPrevented || context.readOnly || !window.EyeDropper)
        return;

      const eyeDropper = new window.EyeDropper();
      eyeDropper
        .open()
        .then((result) => {
          if (result.sRGBHex) {
            const currentAlpha = color?.a ?? 1;
            const newColor = hexToRgb(result.sRGBHex, currentAlpha);
            const newHsv = rgbToHsv(newColor);
            store.setColor(newColor, newHsv);
          }
        })
        .catch((error: unknown) => {
          console.warn("EyeDropper error:", error);
        });
    },
    [color, store, context.readOnly, onClickProp],
  );

  const hasEyeDropper = React.useSyncExternalStore(
    subscribeToEyeDropper,
    getEyeDropperSnapshot,
    getEyeDropperServerSnapshot,
  );

  if (!hasEyeDropper) return null;

  const size = sizeProp ?? (children ? "default" : "icon");

  return (
    <Button
      aria-label={children ? undefined : "Pick a color from the screen"}
      {...props}
      render={renderWithSlot("color-picker-eye-dropper", render, <button />)}
      variant="outline"
      size={size}
      onClick={onEyeDropper}
      disabled={isDisabled}
    >
      {children ?? (
        <IconPlaceholder
          lucide="PipetteIcon"
          tabler="IconColorPicker"
          hugeicons="ColorPickerIcon"
          phosphor="EyedropperIcon"
          remixicon="RiDropperLine"
        />
      )}
    </Button>
  );
}

interface ColorPickerFormatSelectProps
  extends
    Omit<
      SelectProps<ColorFormat>,
      "value" | "defaultValue" | "onValueChange" | "multiple"
    >,
    Pick<
      React.ComponentProps<typeof SelectTrigger>,
      "size" | "className" | "aria-label"
    > {}

function ColorPickerFormatSelect({
  size,
  "aria-label": ariaLabel = "Color format",
  disabled,
  className,
  ...props
}: ColorPickerFormatSelectProps) {
  const context = useColorPickerContext(FORMAT_SELECT_NAME);
  const store = useStoreContext(FORMAT_SELECT_NAME);
  const isDisabled = disabled || context.disabled;

  const format = useStore(store, selectors.format);

  const onFormatChange = React.useCallback(
    (value: unknown) => {
      if (
        typeof value === "string" &&
        colorFormats.includes(value as ColorFormat)
      ) {
        store.setFormat(value as ColorFormat);
      }
    },
    [store],
  );

  return (
    <Select
      {...props}
      items={formatItems}
      value={format}
      onValueChange={onFormatChange}
      disabled={isDisabled}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        size={size ?? "sm"}
        render={renderWithSlot(
          "color-picker-format-select-trigger",
          undefined,
          <button />,
        )}
        className={cn(className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {formatItems.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface ColorPickerInputProps extends Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange" | "color"
> {
  withoutAlpha?: boolean;
}

function ColorPickerInput(props: ColorPickerInputProps) {
  const store = useStoreContext(INPUT_NAME);
  const context = useColorPickerContext(INPUT_NAME);

  const color = useStore(store, selectors.color);
  const format = useStore(store, selectors.format);
  const hsv = useStore(store, selectors.hsv);

  const onColorChange = React.useCallback(
    (newColor: ColorValue, newHsv = rgbToHsv(newColor)) => {
      store.setColor(newColor, newHsv);
    },
    [store],
  );

  if (format === "hex") {
    return (
      <HexInput
        color={color}
        onColorChange={onColorChange}
        context={context}
        {...props}
      />
    );
  }

  if (format === "rgb") {
    return (
      <RgbInput
        color={color}
        onColorChange={onColorChange}
        context={context}
        {...props}
      />
    );
  }

  if (format === "hsl") {
    return (
      <HslInput
        color={color}
        onColorChange={onColorChange}
        context={context}
        {...props}
      />
    );
  }

  if (format === "hsb") {
    return (
      <HsbInput
        hsv={hsv}
        onColorChange={onColorChange}
        context={context}
        {...props}
      />
    );
  }
}

const inputGroupItemVariants = cva("cn-color-picker-input-group-item", {
  variants: {
    position: {
      first: "cn-color-picker-input-group-item-position-first",
      middle: "cn-color-picker-input-group-item-position-middle",
      last: "cn-color-picker-input-group-item-position-last",
      isolated: "",
    },
  },
  defaultVariants: {
    position: "isolated",
  },
});

interface InputGroupItemProps
  extends
    Omit<React.ComponentProps<typeof Input>, "value">,
    VariantProps<typeof inputGroupItemVariants> {
  value?: string | number;
}

function InputGroupItem({
  className,
  position,
  value,
  onChange,
  onBlur,
  ...props
}: InputGroupItemProps) {
  const context = useColorPickerContext(INPUT_NAME);
  const store = useStoreContext(INPUT_NAME);
  const [draft, setDraft] = React.useState<string | null>(null);
  const resetCount = useStore(store, selectors.resetCount);
  const [previousResetCount, setPreviousResetCount] =
    React.useState(resetCount);

  if (previousResetCount !== resetCount) {
    setPreviousResetCount(resetCount);
    setDraft(null);
  }

  return (
    <Input
      render={renderWithSlot("color-picker-input", undefined, <input />)}
      className={cn(inputGroupItemVariants({ position, className }))}
      readOnly={context.readOnly}
      {...props}
      value={draft ?? (value === undefined ? undefined : String(value))}
      onChange={(event) => {
        setDraft(event.target.value);
        onChange?.(event);
      }}
      onBlur={(event) => {
        setDraft(null);
        onBlur?.(event);
      }}
    />
  );
}

interface FormatInputProps extends ColorPickerInputProps {
  color: ColorValue;
  onColorChange: (color: ColorValue, hsv?: HSVColorValue) => void;
  context: ColorPickerContextValue;
}

function HexInput({
  color,
  onColorChange,
  context,
  withoutAlpha,
  className,
  ...props
}: FormatInputProps) {
  const hexValue = rgbToHex(color);
  const alphaValue = Math.round((color?.a ?? 1) * 100);

  const onHexChange = React.useCallback(
    (event: React.ChangeEvent<InputElement>) => {
      const value = event.target.value;
      const parsedColor = parseColorString(value);
      const hasHexAlpha = /^#(?:.{4}|.{8})$/.test(value.trim());
      if (parsedColor && !hasHexAlpha) {
        onColorChange({ ...parsedColor, a: color?.a ?? 1 });
      }
    },
    [color, onColorChange],
  );

  const onAlphaChange = React.useCallback(
    (event: React.ChangeEvent<InputElement>) => {
      const value = Number.parseInt(event.target.value, 10);
      if (!Number.isNaN(value) && value >= 0 && value <= 100) {
        onColorChange({ ...color, a: value / 100 });
      }
    },
    [color, onColorChange],
  );

  if (withoutAlpha) {
    return (
      <InputGroupItem
        aria-label="Hex color value"
        position="isolated"
        {...props}
        placeholder="#000000"
        className={cn("cn-color-picker-hex-input", className)}
        value={hexValue}
        onChange={onHexChange}
        disabled={context.disabled}
      />
    );
  }

  return (
    <div
      data-slot="color-picker-input-wrapper"
      className={cn("cn-color-picker-input-wrapper", className)}
    >
      <InputGroupItem
        aria-label="Hex color value"
        position="first"
        {...props}
        placeholder="#000000"
        className="cn-color-picker-hex-input-2"
        value={hexValue}
        onChange={onHexChange}
        disabled={context.disabled}
      />
      <InputGroupItem
        aria-label="Alpha transparency percentage"
        position="last"
        {...props}
        placeholder="100"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="100"
        className="cn-color-picker-hex-input-3"
        value={alphaValue}
        onChange={onAlphaChange}
        disabled={context.disabled}
      />
    </div>
  );
}

function RgbInput({
  color,
  onColorChange,
  context,
  withoutAlpha,
  className,
  ...props
}: FormatInputProps) {
  const rValue = Math.round(color?.r ?? 0);
  const gValue = Math.round(color?.g ?? 0);
  const bValue = Math.round(color?.b ?? 0);
  const alphaValue = Math.round((color?.a ?? 1) * 100);

  const onChannelChange = React.useCallback(
    (channel: "r" | "g" | "b" | "a", max: number, isAlpha = false) =>
      (event: React.ChangeEvent<InputElement>) => {
        const value = Number.parseInt(event.target.value, 10);
        if (!Number.isNaN(value) && value >= 0 && value <= max) {
          const newValue = isAlpha ? value / 100 : value;
          onColorChange({ ...color, [channel]: newValue });
        }
      },
    [color, onColorChange],
  );

  return (
    <div
      data-slot="color-picker-input-wrapper"
      className={cn("cn-color-picker-input-wrapper-2", className)}
    >
      <InputGroupItem
        aria-label="Red color component (0-255)"
        position="first"
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="255"
        className="cn-color-picker-rgb-input"
        value={rValue}
        onChange={onChannelChange("r", 255)}
        disabled={context.disabled}
      />
      <InputGroupItem
        aria-label="Green color component (0-255)"
        position="middle"
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="255"
        className="cn-color-picker-rgb-input-2"
        value={gValue}
        onChange={onChannelChange("g", 255)}
        disabled={context.disabled}
      />
      <InputGroupItem
        aria-label="Blue color component (0-255)"
        position={withoutAlpha ? "last" : "middle"}
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="255"
        className="cn-color-picker-rgb-input-3"
        value={bValue}
        onChange={onChannelChange("b", 255)}
        disabled={context.disabled}
      />
      {!withoutAlpha && (
        <InputGroupItem
          aria-label="Alpha transparency percentage"
          position="last"
          {...props}
          placeholder="100"
          inputMode="numeric"
          pattern="[0-9]*"
          min="0"
          max="100"
          className="cn-color-picker-rgb-input-4"
          value={alphaValue}
          onChange={onChannelChange("a", 100, true)}
          disabled={context.disabled}
        />
      )}
    </div>
  );
}

function HslInput({
  color,
  onColorChange,
  context,
  withoutAlpha,
  className,
  ...props
}: FormatInputProps) {
  const hsl = React.useMemo(() => rgbToHsl(color), [color]);
  const alphaValue = Math.round((color?.a ?? 1) * 100);

  const onHslChannelChange = React.useCallback(
    (channel: "h" | "s" | "l", max: number) =>
      (event: React.ChangeEvent<InputElement>) => {
        const value = Number.parseInt(event.target.value, 10);
        if (!Number.isNaN(value) && value >= 0 && value <= max) {
          const newHsl = { ...hsl, [channel]: value };
          const newColor = hslToRgb(newHsl, color?.a ?? 1);
          onColorChange(newColor);
        }
      },
    [hsl, color, onColorChange],
  );

  const onAlphaChange = React.useCallback(
    (event: React.ChangeEvent<InputElement>) => {
      const value = Number.parseInt(event.target.value, 10);
      if (!Number.isNaN(value) && value >= 0 && value <= 100) {
        onColorChange({ ...color, a: value / 100 });
      }
    },
    [color, onColorChange],
  );

  return (
    <div
      data-slot="color-picker-input-wrapper"
      className={cn("cn-color-picker-input-wrapper-3", className)}
    >
      <InputGroupItem
        aria-label="Hue degree (0-360)"
        position="first"
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="360"
        className="cn-color-picker-hsl-input"
        value={hsl.h}
        onChange={onHslChannelChange("h", 360)}
        disabled={context.disabled}
      />
      <InputGroupItem
        aria-label="Saturation percentage (0-100)"
        position="middle"
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="100"
        className="cn-color-picker-hsl-input-2"
        value={hsl.s}
        onChange={onHslChannelChange("s", 100)}
        disabled={context.disabled}
      />
      <InputGroupItem
        aria-label="Lightness percentage (0-100)"
        position={withoutAlpha ? "last" : "middle"}
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="100"
        className="cn-color-picker-hsl-input-3"
        value={hsl.l}
        onChange={onHslChannelChange("l", 100)}
        disabled={context.disabled}
      />
      {!withoutAlpha && (
        <InputGroupItem
          aria-label="Alpha transparency percentage"
          position="last"
          {...props}
          placeholder="100"
          inputMode="numeric"
          pattern="[0-9]*"
          min="0"
          max="100"
          className="cn-color-picker-hsl-input-4"
          value={alphaValue}
          onChange={onAlphaChange}
          disabled={context.disabled}
        />
      )}
    </div>
  );
}

interface HsbInputProps extends Omit<FormatInputProps, "color"> {
  hsv: HSVColorValue;
}

function HsbInput({
  hsv,
  onColorChange,
  context,
  withoutAlpha,
  className,
  ...props
}: HsbInputProps) {
  const alphaValue = Math.round((hsv?.a ?? 1) * 100);

  const onHsvChannelChange = React.useCallback(
    (channel: "h" | "s" | "v", max: number) =>
      (event: React.ChangeEvent<InputElement>) => {
        const value = Number.parseInt(event.target.value, 10);
        if (!Number.isNaN(value) && value >= 0 && value <= max) {
          const newHsv = { ...hsv, [channel]: value };
          onColorChange(hsvToRgb(newHsv), newHsv);
        }
      },
    [hsv, onColorChange],
  );

  const onAlphaChange = React.useCallback(
    (event: React.ChangeEvent<InputElement>) => {
      const value = Number.parseInt(event.target.value, 10);
      if (!Number.isNaN(value) && value >= 0 && value <= 100) {
        const newHsv = { ...hsv, a: value / 100 };
        onColorChange(hsvToRgb(newHsv), newHsv);
      }
    },
    [hsv, onColorChange],
  );

  return (
    <div
      data-slot="color-picker-input-wrapper"
      className={cn("cn-color-picker-input-wrapper-4", className)}
    >
      <InputGroupItem
        aria-label="Hue degree (0-360)"
        position="first"
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="360"
        className="cn-color-picker-hsb-input"
        value={hsv?.h ?? 0}
        onChange={onHsvChannelChange("h", 360)}
        disabled={context.disabled}
      />
      <InputGroupItem
        aria-label="Saturation percentage (0-100)"
        position="middle"
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="100"
        className="cn-color-picker-hsb-input-2"
        value={hsv?.s ?? 0}
        onChange={onHsvChannelChange("s", 100)}
        disabled={context.disabled}
      />
      <InputGroupItem
        aria-label="Brightness percentage (0-100)"
        position={withoutAlpha ? "last" : "middle"}
        {...props}
        placeholder="0"
        inputMode="numeric"
        pattern="[0-9]*"
        min="0"
        max="100"
        className="cn-color-picker-hsb-input-3"
        value={hsv?.v ?? 0}
        onChange={onHsvChannelChange("v", 100)}
        disabled={context.disabled}
      />
      {!withoutAlpha && (
        <InputGroupItem
          aria-label="Alpha transparency percentage"
          position="last"
          {...props}
          placeholder="100"
          inputMode="numeric"
          pattern="[0-9]*"
          min="0"
          max="100"
          className="cn-color-picker-hsb-input-4"
          value={alphaValue}
          onChange={onAlphaChange}
          disabled={context.disabled}
        />
      )}
    </div>
  );
}

export {
  ColorPicker,
  ColorPickerAlphaSlider,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerEyeDropper,
  ColorPickerFormatSelect,
  ColorPickerHueSlider,
  ColorPickerInput,
  type ColorPickerProps,
  ColorPickerSwatch,
  ColorPickerTrigger,
  useColorPicker,
};
