import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as BaseFileUpload from "@/registry/bases/base/ui/file-upload";
import * as RadixFileUpload from "@/registry/bases/radix/ui/file-upload";
import { Button } from "@/registry/bases/ui-sdk/ui/button";
import * as UiSdkFileUpload from "@/registry/bases/ui-sdk/ui/file-upload";

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each([
  ["radix", RadixFileUpload],
  ["base", BaseFileUpload],
  ["ui-sdk", UiSdkFileUpload],
])(
  "FileUploadTrigger inside FileUploadDropzone (%s)",
  (_, { FileUpload, FileUploadDropzone, FileUploadTrigger }) => {
    test("opens the file picker once", () => {
      const click = vi.spyOn(HTMLInputElement.prototype, "click");

      render(
        <FileUpload>
          <FileUploadDropzone>
            <FileUploadTrigger>Browse</FileUploadTrigger>
          </FileUploadDropzone>
        </FileUpload>,
      );

      fireEvent.click(screen.getByRole("button", { name: "Browse" }));

      expect(click).toHaveBeenCalledTimes(1);
    });
  },
);

describe("FileUploadTrigger rendered through a UI SDK Button", () => {
  test("opens the file picker once from inside the dropzone", () => {
    const click = vi.spyOn(HTMLInputElement.prototype, "click");

    render(
      <UiSdkFileUpload.FileUpload>
        <UiSdkFileUpload.FileUploadDropzone>
          <UiSdkFileUpload.FileUploadTrigger
            render={(props) => <Button {...props}>Browse</Button>}
          />
        </UiSdkFileUpload.FileUploadDropzone>
      </UiSdkFileUpload.FileUpload>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Browse" }));

    expect(click).toHaveBeenCalledTimes(1);
  });
});
