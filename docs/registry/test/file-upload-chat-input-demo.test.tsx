import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import BaseChatInputDemo from "@/registry/bases/base/examples/file-upload-chat-input-demo";
import RadixChatInputDemo from "@/registry/bases/radix/examples/file-upload-chat-input-demo";
import UiSdkChatInputDemo from "@/registry/bases/ui-sdk/examples/file-upload-chat-input-demo";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

function getFileInput() {
  const input = document.querySelector<HTMLInputElement>("input[type='file']");
  if (!input) throw new Error("No file input rendered");
  return input;
}

function getUploaded() {
  return screen
    .getAllByRole("listitem")
    .map((item) => item.textContent.includes("Upload complete"));
}

describe.each([
  ["radix", RadixChatInputDemo],
  ["base", BaseChatInputDemo],
  ["ui-sdk", UiSdkChatInputDemo],
])("file upload chat input demo (%s)", (_, ChatInputDemo) => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("sends the message", async () => {
    const user = userEvent.setup();
    render(<ChatInputDemo />);

    const message = screen.getByPlaceholderText("Type your message here...");
    await user.type(message, "Hello");
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(message).toHaveValue("");
  });

  test("stays disabled until every file has uploaded", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValue(0.5);
    render(<ChatInputDemo />);

    fireEvent.change(getFileInput(), {
      target: {
        files: [
          new File(["a"], "a.txt", { type: "text/plain" }),
          new File(["b"], "b.txt", { type: "text/plain" }),
        ],
      },
    });

    const message = screen.getByPlaceholderText("Type your message here...");
    await act(() => vi.advanceTimersByTimeAsync(2450));

    expect(getUploaded()).toEqual([true, false]);
    expect(message).toBeDisabled();

    await act(() => vi.advanceTimersByTimeAsync(200));

    expect(getUploaded()).toEqual([true, true]);
    expect(message).toBeEnabled();
  });
});
