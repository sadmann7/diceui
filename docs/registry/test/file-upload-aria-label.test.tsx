import { virtual } from "@guidepup/virtual-screen-reader";
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import * as BaseFileUpload from "@/registry/bases/base/ui/file-upload";
import * as RadixFileUpload from "@/registry/bases/radix/ui/file-upload";
import * as UiSdkFileUpload from "@/registry/bases/ui-sdk/ui/file-upload";

afterEach(async () => {
  await virtual.stop();
});

async function readAllPhrases() {
  await virtual.start({ container: document.body });
  for (let i = 0; i < 20; i++) {
    await virtual.next();
    if ((await virtual.lastSpokenPhrase()) === "end of document") break;
  }
  const phrases = await virtual.spokenPhraseLog();
  await virtual.stop();
  return phrases;
}

describe.each([
  ["radix", RadixFileUpload],
  ["base", BaseFileUpload],
  ["ui-sdk", UiSdkFileUpload],
])("FileUpload (%s) aria-label", (_, { FileUpload }) => {
  test("labels the hidden input with the default label when aria-label is omitted", () => {
    render(<FileUpload />);

    const input = screen.getByLabelText("File upload");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("aria-labelledby");
    expect(input).not.toHaveAttribute("aria-label");
  });

  test("labels the hidden input with the label prop when aria-label is omitted", () => {
    render(<FileUpload label="Upload documents" />);

    const input = screen.getByLabelText("Upload documents");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("aria-labelledby");
    expect(input).not.toHaveAttribute("aria-label");
  });

  test("forwards aria-label to the hidden input and overrides the default label", () => {
    render(<FileUpload aria-label="Upload avatar" />);

    const root = document.querySelector('[data-slot="file-upload"]');
    const input = screen.getByLabelText("Upload avatar");

    expect(root).not.toHaveAttribute("aria-label");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("aria-label", "Upload avatar");
    expect(input).not.toHaveAttribute("aria-labelledby");
    expect(screen.queryByText("File upload")).not.toBeInTheDocument();
  });

  test("lets aria-label win over the label prop", () => {
    render(<FileUpload label="Upload documents" aria-label="Upload avatar" />);

    const input = screen.getByLabelText("Upload avatar");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("aria-label", "Upload avatar");
    expect(input).not.toHaveAttribute("aria-labelledby");
    expect(screen.queryByText("Upload documents")).not.toBeInTheDocument();
  });

  test("falls back to the default or custom label when aria-label is blank", () => {
    const { rerender } = render(<FileUpload aria-label="   " />);

    const defaultInput = screen.getByLabelText("File upload");
    expect(defaultInput).toHaveAttribute("type", "file");
    expect(defaultInput).toHaveAttribute("aria-labelledby");
    expect(defaultInput).not.toHaveAttribute("aria-label");

    rerender(<FileUpload label="Upload documents" aria-label="" />);

    const customInput = screen.getByLabelText("Upload documents");
    expect(customInput).toHaveAttribute("type", "file");
    expect(customInput).toHaveAttribute("aria-labelledby");
    expect(customInput).not.toHaveAttribute("aria-label");
  });

  test("announces the forwarded aria-label without the default sr-only label", async () => {
    render(<FileUpload aria-label="Upload avatar" />);

    const phrases = await readAllPhrases();
    expect(phrases).toEqual(["document", "Upload avatar", "end of document"]);
  });
});
