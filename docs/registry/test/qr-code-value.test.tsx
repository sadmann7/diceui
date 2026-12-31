import "@testing-library/jest-dom/vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseQRCode from "@/registry/bases/base/ui/qr-code";
import * as RadixQRCode from "@/registry/bases/radix/ui/qr-code";
import * as UiSdkQRCode from "@/registry/bases/ui-sdk/ui/qr-code";

const OLD_VALUE = "https://example.com/old";
const NEW_VALUE = "https://example.com/new";

const qrcode = vi.hoisted(() => ({
  toDataURL: vi.fn(),
  toCanvas: vi.fn(),
  toString: vi.fn(),
}));

vi.mock("qrcode", () => ({ default: qrcode }));

function getDataUrl(value: string) {
  return `data:image/png,${encodeURIComponent(value)}`;
}

describe.each([
  ["radix", RadixQRCode],
  ["base", BaseQRCode],
  ["ui-sdk", UiSdkQRCode],
])(
  "QRCode (%s) value",
  (_, { QRCode, QRCodeImage, QRCodeSkeleton, QRCodeSvg, useQRCode }) => {
    const pending = new Map<string, () => void>();

    function ErrorMessage() {
      const error = useQRCode((state) => state.error);
      return error ? <p role="alert">{error.message}</p> : null;
    }

    function getCode(value: string, onGenerated?: () => void) {
      return (
        <QRCode value={value} onGenerated={onGenerated}>
          <QRCodeSkeleton data-testid="skeleton" />
          <QRCodeImage />
          <QRCodeSvg data-testid="svg" />
          <ErrorMessage />
        </QRCode>
      );
    }

    async function finishGenerating(value: string) {
      await waitFor(() => expect(pending.has(value)).toBe(true));
      await act(async () => pending.get(value)?.());
    }

    beforeEach(() => {
      pending.clear();
      qrcode.toDataURL.mockReset().mockImplementation(
        (value: string) =>
          new Promise<string>((resolve) => {
            pending.set(value, () => resolve(getDataUrl(value)));
          }),
      );
      qrcode.toCanvas.mockReset().mockResolvedValue(undefined);
      qrcode.toString
        .mockReset()
        .mockImplementation(async (value: string) => `<svg>${value}</svg>`);
    });

    test("shows the latest value when it changes while generating", async () => {
      const onGenerated = vi.fn();
      const { rerender } = render(getCode(OLD_VALUE, onGenerated));
      await waitFor(() => expect(pending.has(OLD_VALUE)).toBe(true));

      rerender(getCode(NEW_VALUE, onGenerated));
      await finishGenerating(OLD_VALUE);

      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.queryByTestId("svg")).not.toBeInTheDocument();

      await finishGenerating(NEW_VALUE);

      expect(await screen.findByRole("img")).toHaveAttribute(
        "src",
        getDataUrl(NEW_VALUE),
      );
      expect(screen.getByTestId("svg")).toHaveTextContent(NEW_VALUE);
      expect(onGenerated).toHaveBeenCalledTimes(1);
    });

    test("removes the code when the value is cleared", async () => {
      const { rerender } = render(getCode(OLD_VALUE));
      await finishGenerating(OLD_VALUE);
      expect(await screen.findByRole("img")).toHaveAttribute(
        "src",
        getDataUrl(OLD_VALUE),
      );

      rerender(getCode(""));

      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.queryByTestId("svg")).not.toBeInTheDocument();
      expect(screen.getByTestId("skeleton")).toBeInTheDocument();
    });

    test("stays empty when the value is cleared while generating", async () => {
      const onGenerated = vi.fn();
      const { rerender } = render(getCode(OLD_VALUE, onGenerated));
      await waitFor(() => expect(pending.has(OLD_VALUE)).toBe(true));

      rerender(getCode("", onGenerated));
      await finishGenerating(OLD_VALUE);

      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.queryByTestId("svg")).not.toBeInTheDocument();
      expect(onGenerated).not.toHaveBeenCalled();
    });

    test("drops the error when the value is cleared", async () => {
      qrcode.toString.mockRejectedValue(new Error("Too much data"));
      const { rerender } = render(getCode(OLD_VALUE));
      await finishGenerating(OLD_VALUE);
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Too much data",
      );

      rerender(getCode(""));

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    test("removes the old code when a new value fails to encode", async () => {
      const { rerender } = render(getCode(OLD_VALUE));
      await finishGenerating(OLD_VALUE);
      expect(await screen.findByRole("img")).toBeInTheDocument();

      qrcode.toString.mockRejectedValueOnce(new Error("Too much data"));
      rerender(getCode(NEW_VALUE));
      await finishGenerating(NEW_VALUE);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Too much data",
      );
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.queryByTestId("svg")).not.toBeInTheDocument();

      pending.clear();
      rerender(getCode(OLD_VALUE));
      await finishGenerating(OLD_VALUE);

      expect(await screen.findByRole("img")).toHaveAttribute(
        "src",
        getDataUrl(OLD_VALUE),
      );
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    test("shows a value again after switching away and back", async () => {
      const { rerender } = render(getCode(OLD_VALUE));
      await finishGenerating(OLD_VALUE);
      pending.clear();

      rerender(getCode(NEW_VALUE));
      await waitFor(() => expect(pending.has(NEW_VALUE)).toBe(true));
      rerender(getCode(OLD_VALUE));
      await waitFor(() => expect(pending.has(OLD_VALUE)).toBe(true));
      await finishGenerating(NEW_VALUE);
      await finishGenerating(OLD_VALUE);

      expect(await screen.findByRole("img")).toHaveAttribute(
        "src",
        getDataUrl(OLD_VALUE),
      );
      expect(screen.getByTestId("svg")).toHaveTextContent(OLD_VALUE);
    });
  },
);
