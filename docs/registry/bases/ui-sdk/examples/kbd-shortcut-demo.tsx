import { KbdShortcut } from "@/registry/bases/ui-sdk/ui/kbd-shortcut";

export default function KbdShortcutDemo() {
  return (
    <div className="flex flex-col items-start gap-4">
      <KbdShortcut keys="mod+shift+z" />
      <KbdShortcut keys="mod+shift+z mod+y" />
      <KbdShortcut keys="alt+up" />
      <KbdShortcut keys="shift">click</KbdShortcut>
    </div>
  );
}
