import { Hitbox } from "@/registry/bases/base/components/hitbox";
import { Checkbox } from "@/registry/bases/base/ui/checkbox";

export default function HitboxRadiiDemo() {
  return (
    <div className="flex items-center gap-8">
      <div className="flex flex-col items-center gap-4">
        <Hitbox radius="none" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">none</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox radius="sm" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">sm</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox radius="md" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">md</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox radius="lg" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">lg</p>
      </div>
      <div className="flex flex-col items-center gap-4">
        <Hitbox radius="full" debug render={<Checkbox />} />
        <p className="text-sm text-muted-foreground">full</p>
      </div>
    </div>
  );
}
