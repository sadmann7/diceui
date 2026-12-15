import { Stack, StackItem } from "@/registry/bases/ui-sdk/ui/stack";

export default function StackSideDemo() {
  return (
    <div className="flex w-full flex-col items-center gap-52 pt-38 sm:grid sm:grid-cols-2 sm:justify-items-center sm:gap-8 sm:pt-0">
      <Stack className="w-full max-w-[300px]" expandOnHover side="top">
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Top Stack</h3>
          <p className="text-sm text-muted-foreground">
            Items stack toward the top
          </p>
        </StackItem>
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Item 2</h3>
          <p className="text-sm text-muted-foreground">Behind the first</p>
        </StackItem>
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Item 3</h3>
          <p className="text-sm text-muted-foreground">Behind the second</p>
        </StackItem>
      </Stack>
      <Stack className="w-full max-w-[300px]" expandOnHover side="bottom">
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Bottom Stack</h3>
          <p className="text-sm text-muted-foreground">
            Items stack toward the bottom
          </p>
        </StackItem>
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Item 2</h3>
          <p className="text-sm text-muted-foreground">Behind the first</p>
        </StackItem>
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Item 3</h3>
          <p className="text-sm text-muted-foreground">Behind the second</p>
        </StackItem>
      </Stack>
    </div>
  );
}
