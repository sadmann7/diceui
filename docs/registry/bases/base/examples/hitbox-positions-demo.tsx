import { Hitbox } from "@/registry/bases/base/components/hitbox";
import { Checkbox } from "@/registry/bases/base/ui/checkbox";

export default function HitboxPositionsDemo() {
  return (
    <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
      <div className="flex flex-col items-center gap-4">
        <Hitbox debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">all</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox position="top" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">top</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox position="bottom" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">bottom</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox position="left" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">left</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox position="right" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">right</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox position="vertical" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">vertical</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox position="horizontal" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">horizontal</p>
      </div>
    </div>
  );
}
