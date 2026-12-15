import { Scroller } from "@/registry/bases/ui-sdk/ui/scroller";

export default function ScrollerDemo() {
  return (
    <Scroller className="flex h-80 w-full flex-col gap-2.5 p-4">
      {Array.from({ length: 100 }).map((_, index) => (
        <div
          key={index}
          className="flex h-40 flex-col rounded-md bg-accent p-4"
        >
          <div className="text-lg font-medium">Card {index + 1}</div>
          <span className="text-sm text-muted-foreground">
            This is a card description.
          </span>
        </div>
      ))}
    </Scroller>
  );
}
