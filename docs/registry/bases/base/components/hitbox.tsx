import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

type Size = "default" | "sm" | "lg";
type DynamicSize = Size | (string & {});

const sizes: DynamicSize[] = ["default", "sm", "lg"];

const hitboxVariants = cva(
  "relative [--size-default:12px] [--size-lg:16px] [--size-sm:8px] after:absolute after:inset-auto after:content-['']",
  {
    variants: {
      size: {
        default: "[--size:var(--size-default)]",
        sm: "[--size:var(--size-sm)]",
        lg: "[--size:var(--size-lg)]",
        dynamic: "[--size:var(--size)]",
      },
      position: {
        all: "after:inset-[calc(-1*var(--size))]",
        top: "after:inset-x-0 after:top-[calc(-1*var(--size))] after:h-[var(--size)]",
        bottom:
          "after:inset-x-0 after:bottom-[calc(-1*var(--size))] after:h-[var(--size)]",
        left: "after:inset-y-0 after:left-[calc(-1*var(--size))] after:w-[var(--size)]",
        right:
          "after:inset-y-0 after:right-[calc(-1*var(--size))] after:w-[var(--size)]",
        vertical: "after:inset-x-0 after:inset-y-[calc(-1*var(--size))]",
        horizontal: "after:inset-x-[calc(-1*var(--size))] after:inset-y-0",
      },
      radius: {
        none: "",
        sm: "after:rounded-sm",
        md: "after:rounded-md",
        lg: "after:rounded-lg",
        full: "after:rounded-full",
      },
      debug: {
        true: "after:border after:border-dashed after:border-red-500 after:bg-red-500/20",
        false: "",
      },
    },
    defaultVariants: {
      size: "default",
      position: "all",
      radius: "none",
      debug: false,
    },
  },
);

interface HitboxProps
  extends
    useRender.ComponentProps<"div">,
    Omit<VariantProps<typeof hitboxVariants>, "size"> {
  size?: DynamicSize;
}

function Hitbox(props: HitboxProps) {
  const {
    className,
    style,
    size,
    position,
    radius,
    debug = false,
    render,
    ...hitboxProps
  } = props;

  const isDynamicSize = size && !sizes.includes(size);

  return useRender({
    props: {
      ...hitboxProps,
      className: cn(
        hitboxVariants({
          size: isDynamicSize ? "dynamic" : (size as Size),
          position,
          radius,
          debug,
        }),
        className,
      ),
      style: {
        ...(isDynamicSize && { "--size": size }),
        ...style,
      },
    },
    render,
    state: render ? {} : { slot: "hitbox" },
  });
}

export { Hitbox };
