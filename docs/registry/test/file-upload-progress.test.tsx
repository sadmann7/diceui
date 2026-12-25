import "@testing-library/jest-dom/vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import * as React from "react";
import { describe, expect, test, vi } from "vitest";

import * as BaseFileUpload from "@/registry/bases/base/ui/file-upload";
import * as RadixFileUpload from "@/registry/bases/radix/ui/file-upload";
import * as UiSdkFileUpload from "@/registry/bases/ui-sdk/ui/file-upload";

type UploadOptions = Parameters<
  NonNullable<
    React.ComponentProps<typeof RadixFileUpload.FileUpload>["onUpload"]
  >
>[1];

const first = new File(["first"], "first.txt", { type: "text/plain" });
const second = new File(["second"], "second.txt", { type: "text/plain" });

function waitForFrames() {
  return act(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

describe.each([
  ["radix", RadixFileUpload],
  ["base", BaseFileUpload],
  ["ui-sdk", UiSdkFileUpload],
])(
  "FileUpload (%s) progress",
  (
    _,
    { FileUpload, FileUploadItem, FileUploadItemProgress, FileUploadList },
  ) => {
    async function renderFileUpload() {
      const onUpload = vi.fn(
        (_files: File[], _options: UploadOptions) =>
          new Promise<void>(() => {}),
      );

      function Uploader() {
        const [files, setFiles] = React.useState<File[]>([]);

        return (
          <FileUpload
            value={files}
            onValueChange={setFiles}
            onUpload={onUpload}
            multiple
          >
            <FileUploadList>
              {files.map((file) => (
                <FileUploadItem key={file.name} value={file}>
                  <FileUploadItemProgress forceMount />
                </FileUploadItem>
              ))}
            </FileUploadList>
          </FileUpload>
        );
      }

      render(<Uploader />);

      const input = document.querySelector("input[type='file']");
      if (!input) throw new Error("File input not rendered");
      fireEvent.change(input, { target: { files: [first, second] } });

      await waitFor(() => expect(onUpload).toHaveBeenCalledOnce());
      const options = onUpload.mock.calls[0]?.[1];
      if (!options) throw new Error("Upload options not passed");

      const [firstItem, secondItem] = screen.getAllByRole("listitem");
      if (!firstItem || !secondItem) throw new Error("Items not rendered");

      return { options, firstItem, secondItem };
    }

    test("keeps the progress of every file reported in the same frame", async () => {
      const { options, firstItem, secondItem } = await renderFileUpload();

      act(() => {
        options.onProgress(first, 30);
        options.onProgress(second, 60);
      });
      await waitForFrames();

      expect(within(firstItem).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "30",
      );
      expect(within(secondItem).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "60",
      );
    });

    test("shows the latest progress reported for a file in a frame", async () => {
      const { options, firstItem } = await renderFileUpload();

      act(() => {
        options.onProgress(first, 30);
        options.onProgress(first, 80);
      });
      await waitForFrames();

      expect(within(firstItem).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "80",
      );
    });

    test("keeps a file complete when it finishes before its progress is shown", async () => {
      const { options, firstItem } = await renderFileUpload();

      act(() => {
        options.onProgress(first, 50);
        options.onSuccess(first);
      });
      await waitForFrames();

      expect(firstItem).toHaveTextContent("Upload complete");
    });

    test("keeps a file failed when it fails before its progress is shown", async () => {
      const { options, firstItem } = await renderFileUpload();

      act(() => {
        options.onProgress(first, 50);
        options.onError(first, new Error("Network down"));
      });
      await waitForFrames();

      expect(firstItem).toHaveTextContent("Error: Network down");
      expect(within(firstItem).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "0",
      );
    });
  },
);
