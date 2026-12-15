import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import * as BaseFileUpload from "@/registry/bases/base/ui/file-upload";
import * as RadixFileUpload from "@/registry/bases/radix/ui/file-upload";

describe.each([
  ["radix", RadixFileUpload],
  ["base", BaseFileUpload],
])(
  "FileUpload (%s) trigger in dropzone",
  (_, { FileUpload, FileUploadDropzone, FileUploadTrigger }) => {
    function renderUpload() {
      render(
        <FileUpload>
          <FileUploadDropzone>
            <FileUploadTrigger>
              <svg data-testid="icon" aria-hidden="true">
                <path d="M0 0h1v1z" />
              </svg>
              Browse files
            </FileUploadTrigger>
          </FileUploadDropzone>
        </FileUpload>,
      );

      const input = document.querySelector<HTMLInputElement>(
        'input[type="file"]',
      );
      if (!input) throw new Error("Missing file input");
      const inputClick = vi.spyOn(input, "click").mockImplementation(() => {});
      return inputClick;
    }

    test("opens the file picker once when the trigger icon is clicked", () => {
      const inputClick = renderUpload();

      fireEvent.click(screen.getByTestId("icon"));

      expect(inputClick).toHaveBeenCalledTimes(1);
    });

    test("opens the file picker once when the icon's path is clicked", () => {
      const inputClick = renderUpload();

      const path = screen.getByTestId("icon").querySelector("path");
      if (!path) throw new Error("Missing path");
      fireEvent.click(path);

      expect(inputClick).toHaveBeenCalledTimes(1);
    });

    test("opens the file picker once when the trigger text is clicked", () => {
      const inputClick = renderUpload();

      fireEvent.click(screen.getByRole("button", { name: "Browse files" }));

      expect(inputClick).toHaveBeenCalledTimes(1);
    });
  },
);
