import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe.each(["radix", "base", "ui-sdk"])("file upload demos (%s)", (base) => {
  test.each([
    "file-upload",
    "file-upload-validation",
    "file-upload-direct-upload",
    "file-upload-circular-progress",
    "file-upload-fill-progress",
    "file-upload-chat-input",
    "cropper-file-upload",
  ])("names the delete button in %s-demo", async (name) => {
    const { default: Demo } = await import(
      `../bases/${base}/examples/${name}-demo.tsx`
    );
    render(<Demo />);

    const input = document.querySelector<HTMLInputElement>("input[type=file]");
    if (!input) throw new Error("No file input rendered");
    await userEvent.upload(
      input,
      new File(["a"], "photo.png", { type: "image/png" }),
    );

    expect(await screen.findByRole("button", { name: "Delete" })).toBeDefined();
  });
});
