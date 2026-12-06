import { Demo, DemoItemGroup } from "@/components/demo";
import { Shell } from "@/components/shell";
import EditorBaseDemo from "@/registry/bases/base/examples/editor-demo";
import EditorRadixDemo from "@/registry/bases/radix/examples/editor-demo";

export default function PlaygroundPage() {
  return (
    <Shell>
      <Demo>
        <DemoItemGroup>
          <EditorBaseDemo />
        </DemoItemGroup>
        <DemoItemGroup>
          <EditorRadixDemo />
        </DemoItemGroup>
      </Demo>
    </Shell>
  );
}
