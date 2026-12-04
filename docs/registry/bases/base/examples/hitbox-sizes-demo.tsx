import { Hitbox } from "@/registry/bases/base/components/hitbox";
import { Checkbox } from "@/registry/bases/base/ui/checkbox";

export default function HitboxSizesDemo() {
  return (
    <div className="flex items-center gap-8">
      <div className="flex flex-col items-center gap-4">
        <Hitbox debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">default</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox size="sm" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">sm</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox size="lg" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">lg</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox size="10px" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">10px</p>
      </div>
    </div>
  );
}
