import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import * as BaseFileUpload from "@/registry/bases/base/ui/file-upload";
import * as RadixFileUpload from "@/registry/bases/radix/ui/file-upload";
import * as UiSdkFileUpload from "@/registry/bases/ui-sdk/ui/file-upload";

const file = new File(["hello"], "hello.txt", { type: "text/plain" });

describe.each([
  ["radix", RadixFileUpload],
  ["base", BaseFileUpload],
  ["ui-sdk", UiSdkFileUpload],
])(
  "FileUploadItem (%s) status",
  (
    _,
    { FileUpload, FileUploadItem, FileUploadItemMetadata, FileUploadList },
  ) => {
    test("keeps the status its description points to next to its children", () => {
      render(
        <FileUpload value={[file]}>
          <FileUploadList>
            <FileUploadItem value={file}>
              <FileUploadItemMetadata />
            </FileUploadItem>
          </FileUploadList>
        </FileUpload>,
      );

      const item = screen.getByRole("listitem");
      const ids = item.getAttribute("aria-describedby")?.split(" ") ?? [];
      const status = ids
        .map((id) => document.getElementById(id))
        .find((element) => element?.textContent === "Ready to upload");

      expect(status).toBeInTheDocument();
      expect(item).toHaveTextContent("hello.txt");
    });
  },
);
