import { Stack, StackItem } from "@/registry/bases/ui-sdk/ui/stack";

export default function StackNoExpandDemo() {
  return (
    <div className="flex min-h-[400px] w-full items-center justify-center">
      <Stack expandOnHover={false} className="w-full max-w-[360px]">
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Static Stack</h3>
          <p className="text-sm text-muted-foreground">
            This stack doesn't expand on hover
          </p>
        </StackItem>
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Item 2</h3>
          <p className="text-sm text-muted-foreground">
            The stacking effect remains constant
          </p>
        </StackItem>
        <StackItem className="flex flex-col gap-2">
          <h3 className="font-semibold">Item 3</h3>
          <p className="text-sm text-muted-foreground">
            Perfect for permanent visual hierarchy
          </p>
        </StackItem>
      </Stack>
    </div>
  );
}
