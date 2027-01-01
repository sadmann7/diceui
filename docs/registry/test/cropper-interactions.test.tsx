import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as BaseCropper from "@/registry/bases/base/ui/cropper";
import * as RadixCropper from "@/registry/bases/radix/ui/cropper";
import * as UiSdkCropper from "@/registry/bases/ui-sdk/ui/cropper";

describe.each([
  ["radix", RadixCropper],
  ["base", BaseCropper],
  ["ui-sdk", UiSdkCropper],
])("Cropper (%s) interactions", (_, parts) => {
  const { Cropper, CropperImage, CropperVideo } = parts;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function getCropper() {
    const cropper = document.querySelector<HTMLElement>(
      "[data-slot='cropper']",
    );
    if (!cropper) throw new Error("Cropper not rendered");
    return cropper;
  }

  function getTransform() {
    return screen.getByAltText("Media").style.transform;
  }

  function advanceFrame() {
    act(() => {
      vi.advanceTimersToNextFrame();
    });
  }

  function advanceTime(ms: number) {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  }

  function mockBounds(bounds: DOMRect, scale = 1) {
    Object.assign(getCropper().style, {
      width: `${bounds.width}px`,
      height: `${bounds.height}px`,
    });
    Object.defineProperties(getCropper(), {
      offsetWidth: { value: bounds.width, configurable: true },
      offsetHeight: { value: bounds.height, configurable: true },
    });
    vi.spyOn(getCropper(), "getBoundingClientRect").mockReturnValue(
      new DOMRect(
        bounds.x,
        bounds.y,
        bounds.width * scale,
        bounds.height * scale,
      ),
    );
  }

  function loadMedia(
    bounds = new DOMRect(0, 0, 400, 300),
    naturalSize = { naturalWidth: 800, naturalHeight: 600 },
  ) {
    const image = screen.getByAltText<HTMLImageElement>("Media");
    Object.defineProperties(image, {
      complete: { value: true },
      naturalWidth: { value: naturalSize.naturalWidth },
      naturalHeight: { value: naturalSize.naturalHeight },
    });
    mockBounds(bounds);
    fireEvent.load(image);
    advanceFrame();
  }

  function renderCropper(
    props: React.ComponentProps<typeof BaseCropper.Cropper> = {},
    bounds?: DOMRect,
    naturalSize?: { naturalWidth: number; naturalHeight: number },
  ) {
    const onCropChange = vi.fn();
    const onCropComplete = vi.fn();
    const onMediaLoaded = vi.fn();
    const onInteractionEnd = vi.fn();
    const onLoad = vi.fn();

    function getElement() {
      return (
        <Cropper
          aspectRatio={1}
          onCropChange={onCropChange}
          onCropComplete={onCropComplete}
          onMediaLoaded={onMediaLoaded}
          onInteractionEnd={onInteractionEnd}
          {...props}
        >
          <CropperImage src="/image.png" alt="Media" onLoad={() => onLoad()} />
        </Cropper>
      );
    }

    const result = render(getElement());
    loadMedia(bounds, naturalSize);

    return {
      onCropChange,
      onCropComplete,
      onMediaLoaded,
      onInteractionEnd,
      onLoad,
      rerender: () => result.rerender(getElement()),
    };
  }

  function press(key: string, times = 1) {
    for (let i = 0; i < times; i++) {
      fireEvent.keyDown(getCropper(), { key });
    }
    fireEvent.keyUp(getCropper(), { key });
  }

  function wheel(deltaY: number) {
    fireEvent.wheel(getCropper(), { deltaY, clientX: 200, clientY: 150 });
  }

  function getTouches(distance: number, angle = 0) {
    const radians = (angle * Math.PI) / 180;

    return [-1, 1].map((side, identifier) => ({
      identifier,
      target: getCropper(),
      clientX: 200 + (side * distance * Math.cos(radians)) / 2,
      clientY: 150 + (side * distance * Math.sin(radians)) / 2,
    }));
  }

  function pinch(fromDistance: number, toDistance: number) {
    const cropper = getCropper();

    fireEvent.touchStart(cropper, { touches: getTouches(fromDistance) });
    fireEvent.touchMove(document, { touches: getTouches(toDistance) });
    advanceFrame();
    advanceFrame();
    fireEvent.touchEnd(document);
  }

  test("moves one step for each arrow key press", () => {
    const { onCropChange } = renderCropper();

    press("ArrowRight", 3);

    expect(onCropChange.mock.calls).toEqual([
      [{ x: 1, y: 0 }],
      [{ x: 2, y: 0 }],
      [{ x: 3, y: 0 }],
    ]);
    expect(getTransform()).toContain("translate(3px, 0px)");

    press("ArrowLeft", 5);

    expect(getTransform()).toContain("translate(-2px, 0px)");
  });

  test("stops at the edge of the media", () => {
    const { onCropChange } = renderCropper({ keyboardStep: 30 });

    press("ArrowRight", 3);

    expect(onCropChange.mock.calls).toEqual([
      [{ x: 30, y: 0 }],
      [{ x: 50, y: 0 }],
    ]);
    expect(getTransform()).toContain("translate(50px, 0px)");
  });

  test("reports the cropped area after a one pixel move", () => {
    const { onCropComplete } = renderCropper({ allowOverflow: true });

    press("ArrowRight");

    expect(onCropComplete).toHaveBeenCalledExactlyOnceWith(
      { x: 12.25, y: 0, width: 75, height: 100 },
      { x: 98, y: 0, width: 600, height: 600 },
    );
  });

  test("ends a wheel zoom with the cropped area at the new zoom", () => {
    const { onCropComplete, onInteractionEnd } = renderCropper();

    wheel(-100);
    wheel(-100);

    expect(getTransform()).toContain("scale(2)");
    expect(onCropComplete).not.toHaveBeenCalled();

    advanceTime(250);

    expect(onInteractionEnd).toHaveBeenCalledOnce();
    expect(onCropComplete).toHaveBeenCalledExactlyOnceWith(
      { x: 31.25, y: 25, width: 37.5, height: 50 },
      { x: 250, y: 150, width: 300, height: 300 },
    );
  });

  test("ends a drag that starts during a wheel zoom when the mouse is released", () => {
    const { onCropComplete } = renderCropper();

    wheel(-100);
    fireEvent.mouseDown(getCropper(), { clientX: 200, clientY: 150 });
    advanceTime(250);

    expect(onCropComplete).not.toHaveBeenCalled();

    fireEvent.mouseMove(document, { clientX: 220, clientY: 150 });
    advanceFrame();
    fireEvent.mouseUp(document);

    expect(getTransform()).toContain("translate(20px, 0px)");
    expect(onCropComplete).toHaveBeenCalledOnce();
  });

  test("keeps a drag going when the wheel turns during it", () => {
    const { onCropComplete } = renderCropper();

    fireEvent.mouseDown(getCropper(), { clientX: 200, clientY: 150 });
    wheel(-100);
    advanceTime(250);

    expect(onCropComplete).not.toHaveBeenCalled();

    fireEvent.mouseUp(document);

    expect(onCropComplete).toHaveBeenCalledOnce();
  });

  test("ends a wheel zoom after an arrow key that was never released", () => {
    const { onCropComplete } = renderCropper();

    fireEvent.keyDown(getCropper(), { key: "ArrowRight" });
    wheel(-100);
    advanceTime(250);

    expect(onCropComplete).toHaveBeenCalledOnce();
  });

  test("keeps a held arrow key going when the wheel turns during it", () => {
    const { onCropComplete } = renderCropper();

    fireEvent.keyDown(getCropper(), { key: "ArrowRight" });
    wheel(-100);
    advanceTime(100);
    fireEvent.keyDown(getCropper(), { key: "ArrowRight", repeat: true });
    advanceTime(250);

    expect(onCropComplete).not.toHaveBeenCalled();

    fireEvent.keyUp(getCropper(), { key: "ArrowRight" });

    expect(onCropComplete).toHaveBeenCalledOnce();
  });

  test("reports the last position of a held arrow key after a wheel zoom ended", () => {
    const { onCropComplete } = renderCropper({ allowOverflow: true });

    fireEvent.keyDown(getCropper(), { key: "ArrowRight" });
    wheel(-100);
    advanceTime(250);
    fireEvent.keyDown(getCropper(), { key: "ArrowRight", repeat: true });
    fireEvent.keyUp(getCropper(), { key: "ArrowRight" });

    expect(onCropComplete).toHaveBeenCalledTimes(2);
    const [afterWheel, afterKey] = onCropComplete.mock.calls;
    expect(afterKey).not.toEqual(afterWheel);
  });

  test("settles when the crop is an inline object and the area is kept in state", () => {
    const onCropAreaChange = vi.fn();

    function Demo() {
      const [, setArea] = React.useState<unknown>(null);

      return (
        <Cropper
          crop={{ x: 0, y: 0 }}
          onCropAreaChange={(_, croppedAreaPixels) => {
            onCropAreaChange(croppedAreaPixels);
            setArea(croppedAreaPixels);
          }}
        >
          <CropperImage src="/image.png" alt="Media" />
        </Cropper>
      );
    }

    render(<Demo />);
    loadMedia();
    advanceFrame();
    advanceFrame();
    const calls = onCropAreaChange.mock.calls.length;

    for (let i = 0; i < 5; i++) advanceFrame();

    expect(calls).toBeGreaterThan(0);
    expect(onCropAreaChange).toHaveBeenCalledTimes(calls);
  });

  test("keeps the crop inside the media after pinching out", () => {
    renderCropper({ keyboardStep: 500 });

    wheel(-200);
    advanceTime(250);
    press("ArrowRight");
    expect(getTransform()).toBe("translate(250px, 0px) rotate(0deg) scale(2)");

    pinch(200, 100);

    expect(getTransform()).toBe("translate(50px, 0px) rotate(0deg) scale(1)");
  });

  test("zooms toward the pointer before the first mouse press", () => {
    renderCropper({}, new DOMRect(100, 200, 400, 300));

    fireEvent.wheel(getCropper(), {
      deltaY: -100,
      clientX: 300,
      clientY: 350,
    });

    expect(getTransform()).toBe("translate(0px, 0px) rotate(0deg) scale(1.5)");
  });

  test("follows the distance between two fingers across a whole pinch", () => {
    renderCropper();
    const cropper = getCropper();

    fireEvent.touchStart(cropper, { touches: getTouches(100) });
    for (const distance of [120, 140, 160, 180, 200]) {
      fireEvent.touchMove(document, { touches: getTouches(distance) });
      advanceFrame();
    }
    fireEvent.touchEnd(document);

    const scale = Number(/scale\((.+)\)/.exec(getTransform())?.[1]);
    expect(scale).toBeCloseTo(2);
  });

  test("follows the angle between two fingers across a whole pinch", () => {
    renderCropper();
    const cropper = getCropper();

    fireEvent.touchStart(cropper, { touches: getTouches(100) });
    for (const angle of [10, 20, 30]) {
      fireEvent.touchMove(document, { touches: getTouches(100, angle) });
      advanceFrame();
    }
    fireEvent.touchEnd(document);

    const rotation = Number(/rotate\((.+)deg\)/.exec(getTransform())?.[1]);
    expect(rotation).toBeCloseTo(30);
  });

  test("ends the drag when the browser cancels the touch", () => {
    const { onCropComplete, onInteractionEnd } = renderCropper();
    const cropper = getCropper();

    fireEvent.touchStart(cropper, {
      touches: [{ identifier: 0, target: cropper, clientX: 200, clientY: 150 }],
    });
    fireEvent.touchCancel(document);

    expect(onInteractionEnd).toHaveBeenCalledOnce();
    expect(onCropComplete).toHaveBeenCalledOnce();

    fireEvent.touchMove(document, {
      touches: [{ identifier: 1, target: cropper, clientX: 230, clientY: 150 }],
    });
    advanceFrame();

    expect(getTransform()).toContain("translate(0px, 0px)");
  });

  test("keeps an overflowing crop when the media loads again", () => {
    const { onCropChange } = renderCropper({
      allowOverflow: true,
      keyboardStep: 80,
    });

    press("ArrowRight");
    fireEvent.load(screen.getByAltText("Media"));
    advanceFrame();

    expect(onCropChange).toHaveBeenCalledExactlyOnceWith({ x: 80, y: 0 });
    expect(getTransform()).toContain("translate(80px, 0px)");
  });

  test.each([
    ["wide", 1600, 600, 800, 300],
    ["tall", 600, 1600, 400, 1066.67],
    ["small", 80, 40, 600, 300],
  ])(
    "covers the container with %s media and objectFit cover",
    (_, naturalWidth, naturalHeight, width, height) => {
      const onCropSizeChange = vi.fn();
      const { onMediaLoaded } = renderCropper(
        { objectFit: "cover", aspectRatio: 4 / 3, onCropSizeChange },
        undefined,
        { naturalWidth, naturalHeight },
      );

      const { style } = screen.getByAltText("Media");
      expect(Number.parseFloat(style.width)).toBeCloseTo(width, 1);
      expect(Number.parseFloat(style.height)).toBeCloseTo(height, 1);
      expect(onMediaLoaded.mock.lastCall?.[0].width).toBeCloseTo(width, 1);
      expect(onMediaLoaded.mock.lastCall?.[0].height).toBeCloseTo(height, 1);
      expect(onCropSizeChange).toHaveBeenLastCalledWith({
        width: 400,
        height: 300,
      });
    },
  );

  test("reports an empty size when the media loads while hidden", () => {
    const onMediaLoaded = vi.fn();
    render(
      <Cropper style={{ display: "none" }} onMediaLoaded={onMediaLoaded}>
        <CropperImage src="/image.png" alt="Media" />
      </Cropper>,
    );
    const image = screen.getByAltText("Media");
    Object.defineProperties(image, {
      naturalWidth: { value: 1600 },
      naturalHeight: { value: 800 },
    });
    fireEvent.load(image);

    expect(onMediaLoaded).toHaveBeenCalledExactlyOnceWith({
      width: 0,
      height: 0,
      naturalWidth: 1600,
      naturalHeight: 800,
    });
  });

  test("keeps the crop when the cropper is hidden", () => {
    const onCropAreaChange = vi.fn();

    function getElement(zoom: number) {
      return (
        <Cropper
          zoom={zoom}
          aspectRatio={1}
          keyboardStep={40}
          onCropAreaChange={onCropAreaChange}
        >
          <CropperImage src="/image.png" alt="Media" />
        </Cropper>
      );
    }

    const { rerender } = render(getElement(2));
    loadMedia();
    press("ArrowRight");
    advanceFrame();
    onCropAreaChange.mockClear();

    mockBounds(new DOMRect());
    getCropper().style.width = "100%";
    getCropper().style.height = "300px";
    fireEvent.load(screen.getByAltText("Media"));
    advanceFrame();
    rerender(getElement(1.5));
    advanceFrame();
    advanceFrame();

    expect(getTransform()).toContain("translate(40px, 0px)");
    expect(onCropAreaChange).not.toHaveBeenCalled();
  });

  test("keeps the crop when the cropper is hidden during a drag", () => {
    renderCropper();
    fireEvent.mouseDown(getCropper(), { clientX: 200, clientY: 150 });
    fireEvent.mouseMove(document, { clientX: 230, clientY: 150 });
    advanceFrame();
    expect(getTransform()).toContain("translate(30px, 0px)");

    mockBounds(new DOMRect());
    fireEvent.load(screen.getByAltText("Media"));
    fireEvent.mouseMove(document, { clientX: 235, clientY: 150 });
    advanceFrame();
    fireEvent.mouseUp(document);

    expect(getTransform()).toContain("translate(30px, 0px)");
  });

  test("covers the container when the media loads in a scaled dialog", () => {
    render(
      <Cropper objectFit="cover">
        <CropperImage src="/image.png" alt="Media" />
      </Cropper>,
    );
    const image = screen.getByAltText("Media");
    Object.defineProperties(image, {
      naturalWidth: { value: 1600 },
      naturalHeight: { value: 800 },
    });
    mockBounds(new DOMRect(0, 0, 400, 300), 0.95);
    fireEvent.load(image);

    expect(image).toHaveStyle({ width: "600px", height: "300px" });
  });

  test("keeps the crop inside the media when a pinch rotates and pans", () => {
    function Demo() {
      const [rotation, setRotation] = React.useState(90);

      return (
        <Cropper
          aspectRatio={4 / 3}
          rotation={rotation}
          onRotationChange={setRotation}
        >
          <CropperImage src="/image.png" alt="Media" />
        </Cropper>
      );
    }

    render(<Demo />);
    loadMedia(undefined, { naturalWidth: 1600, naturalHeight: 800 });
    const cropper = getCropper();

    fireEvent.touchStart(cropper, { touches: getTouches(100, 90) });
    for (const angle of [60, 30, 0]) {
      fireEvent.touchMove(document, { touches: getTouches(100, angle) });
      advanceFrame();
    }
    fireEvent.touchMove(document, {
      touches: getTouches(100).map((touch) => ({
        ...touch,
        clientX: touch.clientX + 200,
      })),
    });
    advanceFrame();
    fireEvent.touchEnd(document);

    const x = Number(/translate\((.+?)px/.exec(getTransform())?.[1]);
    expect(x).toBeCloseTo(66.67, 1);
  });

  test("measures a video that loaded before it mounted", () => {
    vi.spyOn(HTMLVideoElement.prototype, "videoWidth", "get").mockReturnValue(
      1600,
    );
    vi.spyOn(HTMLVideoElement.prototype, "videoHeight", "get").mockReturnValue(
      800,
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(300);
    const onMediaLoaded = vi.fn();

    render(
      <Cropper
        style={{ width: 400, height: 300 }}
        objectFit="cover"
        onMediaLoaded={onMediaLoaded}
      >
        <CropperVideo src="/video.mp4" />
      </Cropper>,
    );

    expect(onMediaLoaded).toHaveBeenCalledExactlyOnceWith({
      width: 600,
      height: 300,
      naturalWidth: 1600,
      naturalHeight: 800,
    });
  });

  test("calls onMediaLoaded for a video only when it loads or resizes", () => {
    const onMediaLoaded = vi.fn();

    function getElement(rotation: number, objectFit?: "cover") {
      return (
        <Cropper
          rotation={rotation}
          objectFit={objectFit}
          onMediaLoaded={onMediaLoaded}
        >
          <CropperVideo src="/video.mp4" data-testid="video" />
        </Cropper>
      );
    }

    const { rerender } = render(getElement(0));
    const video = screen.getByTestId("video");
    Object.defineProperties(video, {
      videoWidth: { value: 1600 },
      videoHeight: { value: 800 },
    });
    mockBounds(new DOMRect(0, 0, 400, 300));
    fireEvent.loadedMetadata(video);
    expect(onMediaLoaded).toHaveBeenCalledTimes(1);

    rerender(getElement(5));
    rerender(getElement(10));
    expect(onMediaLoaded).toHaveBeenCalledTimes(1);

    rerender(getElement(10, "cover"));
    expect(onMediaLoaded).toHaveBeenCalledTimes(2);

    fireEvent.loadedMetadata(video);
    expect(onMediaLoaded).toHaveBeenCalledTimes(3);
  });

  test("doesn't call onLoad again when the parent rerenders", () => {
    const { onLoad, onMediaLoaded, rerender } = renderCropper();
    expect(onLoad).toHaveBeenCalledOnce();

    rerender();

    expect(onLoad).toHaveBeenCalledOnce();
    expect(onMediaLoaded).toHaveBeenCalledOnce();
  });
});
