import { Button } from "@/registry/bases/radix/ui/button";
import { KbdShortcut } from "@/registry/bases/radix/ui/kbd-shortcut";
import {
  ShortcutsDialog,
  ShortcutsDialogContent,
  ShortcutsDialogCount,
  ShortcutsDialogEmpty,
  ShortcutsDialogGroup,
  ShortcutsDialogHeader,
  ShortcutsDialogInput,
  ShortcutsDialogItem,
  ShortcutsDialogItemKeys,
  ShortcutsDialogItemLabel,
  ShortcutsDialogList,
  ShortcutsDialogTitle,
  ShortcutsDialogToolbar,
  ShortcutsDialogTrigger,
} from "@/registry/bases/radix/ui/shortcuts-dialog";

const shortcuts = [
  { label: "Search", keys: "/" },
  { label: "New message", keys: "c" },
  { label: "Reply", keys: "r" },
  { label: "Forward", keys: "f" },
  { label: "Send", keys: "mod+enter" },
  { label: "Archive", keys: "e" },
  { label: "Mark as unread", keys: "shift+u" },
  { label: "Undo", keys: "mod+z" },
];

export default function ShortcutsDialogFlatDemo() {
  return (
    <ShortcutsDialog>
      <ShortcutsDialogTrigger asChild>
        <Button variant="outline">Mail shortcuts</Button>
      </ShortcutsDialogTrigger>
      <ShortcutsDialogContent>
        <ShortcutsDialogHeader>
          <ShortcutsDialogTitle>Mail shortcuts</ShortcutsDialogTitle>
        </ShortcutsDialogHeader>
        <ShortcutsDialogToolbar>
          <ShortcutsDialogInput>
            <ShortcutsDialogCount />
          </ShortcutsDialogInput>
        </ShortcutsDialogToolbar>
        <ShortcutsDialogList>
          <ShortcutsDialogEmpty />
          <ShortcutsDialogGroup>
            {shortcuts.map((shortcut) => (
              <ShortcutsDialogItem key={shortcut.label}>
                <ShortcutsDialogItemLabel>
                  {shortcut.label}
                </ShortcutsDialogItemLabel>
                <ShortcutsDialogItemKeys>
                  <KbdShortcut keys={shortcut.keys} />
                </ShortcutsDialogItemKeys>
              </ShortcutsDialogItem>
            ))}
          </ShortcutsDialogGroup>
        </ShortcutsDialogList>
      </ShortcutsDialogContent>
    </ShortcutsDialog>
  );
}
