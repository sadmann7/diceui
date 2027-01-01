"use client";

import { useControlled } from "@base-ui/utils/useControlled";
import { cn } from "cn";
import * as React from "react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
} from "@/registry/bases/ui-sdk/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerTitle,
  DrawerTrigger,
} from "@/registry/bases/ui-sdk/ui/drawer";

const ROOT_NAME = "ResponsiveDialog";

const IsMobileContext = React.createContext<boolean | null>(null);

function useIsMobileContext() {
  const isMobile = React.useContext(IsMobileContext);

  if (isMobile === null) {
    throw new Error(
      `\`useIsMobileContext\` must be used within \`${ROOT_NAME}\``,
    );
  }

  return isMobile;
}

function useIsBelowBreakpoint(breakpoint: number) {
  const subscribe = React.useCallback(
    (onStoreChange: () => void) => {
      const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
      mql.addEventListener("change", onStoreChange);
      return () => mql.removeEventListener("change", onStoreChange);
    },
    [breakpoint],
  );

  const getSnapshot = React.useCallback(
    () => window.innerWidth < breakpoint,
    [breakpoint],
  );

  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function getServerSnapshot() {
  return false;
}

// UI SDK renders in place, so without this a tap on the backdrop focuses the
// closest focusable ancestor and the trigger never gets focus back.
function onBackdropMouseDown(event: MouseEvent) {
  const target = event.target as Element;
  if (
    target.matches(
      "[data-slot=drawer-viewport], [data-slot=drawer-backdrop], [data-slot=dialog-backdrop]",
    )
  ) {
    event.preventDefault();
  }
}

interface ResponsiveDialogProps {
  breakpoint?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
  modal?: boolean;
}

function ResponsiveDialog({
  breakpoint = 768,
  open: openProp,
  defaultOpen = false,
  onOpenChange: onOpenChangeProp,
  ...props
}: ResponsiveDialogProps) {
  const isMobile = useIsBelowBreakpoint(breakpoint);

  const [open, setOpenState] = useControlled({
    controlled: openProp,
    default: defaultOpen,
    name: ROOT_NAME,
    state: "open",
  });

  function onOpenChange(nextOpen: boolean) {
    if (nextOpen === open) return;
    onOpenChangeProp?.(nextOpen);
    setOpenState(nextOpen);
  }

  React.useEffect(() => {
    if (!open) return;

    document.addEventListener("mousedown", onBackdropMouseDown);
    return () => document.removeEventListener("mousedown", onBackdropMouseDown);
  }, [open]);

  if (isMobile) {
    return (
      <IsMobileContext.Provider value={isMobile}>
        <Drawer
          open={open}
          onOpenChange={onOpenChange}
          showSwipeHandle
          {...props}
        />
      </IsMobileContext.Provider>
    );
  }

  return (
    <IsMobileContext.Provider value={isMobile}>
      <Dialog open={open} onOpenChange={onOpenChange} {...props} />
    </IsMobileContext.Provider>
  );
}

interface ResponsiveDialogTriggerProps extends Omit<
  React.ComponentProps<"button">,
  "value"
> {
  render?: React.ReactElement;
}

function ResponsiveDialogTrigger({
  render,
  children,
  ...props
}: ResponsiveDialogTriggerProps) {
  const isMobile = useIsMobileContext();

  if (isMobile) {
    return (
      <DrawerTrigger data-variant="drawer" render={render} {...props}>
        {children}
      </DrawerTrigger>
    );
  }

  return (
    <DialogTrigger data-variant="dialog" render={render} {...props}>
      {children}
    </DialogTrigger>
  );
}

interface ResponsiveDialogCloseProps extends Omit<
  React.ComponentProps<"button">,
  "value"
> {
  render?: React.ReactElement;
}

function ResponsiveDialogClose({
  render,
  children,
  ...props
}: ResponsiveDialogCloseProps) {
  const isMobile = useIsMobileContext();

  if (isMobile) {
    return (
      <DrawerClose data-variant="drawer" render={render} {...props}>
        {children}
      </DrawerClose>
    );
  }

  return (
    <DialogClose data-variant="dialog" render={render} {...props}>
      {children}
    </DialogClose>
  );
}

function ResponsiveDialogOverlay({ ...props }: React.ComponentProps<"div">) {
  const isMobile = useIsMobileContext();

  if (isMobile) {
    return <DrawerOverlay data-variant="drawer" {...props} />;
  }

  return <DialogOverlay data-variant="dialog" {...props} />;
}

function ResponsiveDialogContent({
  className,
  showCloseButton,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  const isMobile = useIsMobileContext();

  if (isMobile) {
    return (
      <DrawerContent
        data-variant="drawer"
        className={cn("cn-responsive-dialog-content", className)}
        {...props}
      />
    );
  }

  return (
    <DialogContent
      data-variant="dialog"
      className={className}
      showCloseButton={showCloseButton}
      {...props}
    />
  );
}

function ResponsiveDialogHeader({
  ...props
}: React.ComponentProps<typeof DialogHeader>) {
  const isMobile = useIsMobileContext();

  if (isMobile) {
    return <DrawerHeader data-variant="drawer" {...props} />;
  }

  return <DialogHeader data-variant="dialog" {...props} />;
}

function ResponsiveDialogFooter({
  className,
  showCloseButton,
  ...props
}: React.ComponentProps<typeof DialogFooter>) {
  const isMobile = useIsMobileContext();

  if (isMobile) {
    return (
      <DrawerFooter
        data-variant="drawer"
        className={cn(
          "pt-(--drawer-footer-pt,0px) [[data-slot=drawer-header]+&]:[--drawer-footer-pt:--spacing(4)]",
          className,
        )}
        {...props}
      />
    );
  }

  return (
    <DialogFooter
      data-variant="dialog"
      className={className}
      showCloseButton={showCloseButton}
      {...props}
    />
  );
}

function ResponsiveDialogTitle({ ...props }: React.ComponentProps<"h2">) {
  const isMobile = useIsMobileContext();

  if (isMobile) {
    return <DrawerTitle data-variant="drawer" {...props} />;
  }

  return <DialogTitle data-variant="dialog" {...props} />;
}

function ResponsiveDialogDescription({ ...props }: React.ComponentProps<"p">) {
  const isMobile = useIsMobileContext();

  if (isMobile) {
    return <DrawerDescription data-variant="drawer" {...props} />;
  }

  return <DialogDescription data-variant="dialog" {...props} />;
}

export {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogOverlay,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
};
