"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { clamp } from "@base-ui/utils/clamp";
import { NOOP } from "@base-ui/utils/empty";
import { ownerDocument } from "@base-ui/utils/owner";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useAnimationFrame } from "@base-ui/utils/useAnimationFrame";
import { useIdleCallback } from "@base-ui/utils/useIdleCallback";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useTimeout } from "@base-ui/utils/useTimeout";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

const ROOT_NAME = "Cropper";
const ROOT_IMPL_NAME = "CropperImpl";
const IMAGE_NAME = "CropperImage";
const VIDEO_NAME = "CropperVideo";
const AREA_NAME = "CropperArea";

interface Point {
  x: number;
  y: number;
}

interface GestureEvent extends UIEvent {
  rotation: number;
  scale: number;
  clientX: number;
  clientY: number;
}

interface Size {
  width: number;
  height: number;
}

interface Area {
  width: number;
  height: number;
  x: number;
  y: number;
}

interface MediaSize {
  width: number;
  height: number;
  naturalWidth: number;
  naturalHeight: number;
}

type Shape = "rectangle" | "circle";
type ObjectFit = "contain" | "cover" | "horizontal-cover" | "vertical-cover";

const DPR = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

function snapToDevicePixel(n: number): number {
  return Math.round(n * DPR) / DPR;
}

function getDistanceBetweenPoints(pointA: Point, pointB: Point): number {
  return Math.sqrt((pointA.y - pointB.y) ** 2 + (pointA.x - pointB.x) ** 2);
}

function getCenter(a: Point, b: Point): Point {
  return {
    x: (b.x + a.x) * 0.5,
    y: (b.y + a.y) * 0.5,
  };
}

function getRotationBetweenPoints(pointA: Point, pointB: Point): number {
  return (Math.atan2(pointB.y - pointA.y, pointB.x - pointA.x) * 180) / Math.PI;
}

function getRadianAngle(degreeValue: number): number {
  return (degreeValue * Math.PI) / 180;
}

function rotateSize(width: number, height: number, rotation: number): Size {
  const rotRad = getRadianAngle(rotation);
  const cosRot = Math.cos(rotRad);
  const sinRot = Math.sin(rotRad);

  return {
    width: Math.abs(cosRot * width) + Math.abs(sinRot * height),
    height: Math.abs(sinRot * width) + Math.abs(cosRot * height),
  };
}

function getCropSize(
  mediaWidth: number,
  mediaHeight: number,
  contentWidth: number,
  contentHeight: number,
  aspect: number,
  rotation = 0,
): Size {
  const { width, height } = rotateSize(mediaWidth, mediaHeight, rotation);
  const fittingWidth = Math.min(width, contentWidth);
  const fittingHeight = Math.min(height, contentHeight);

  return fittingWidth > fittingHeight * aspect
    ? {
        width: fittingHeight * aspect,
        height: fittingHeight,
      }
    : {
        width: fittingWidth,
        height: fittingWidth / aspect,
      };
}

function onPositionClamp(
  position: Point,
  mediaSize: Size,
  cropSize: Size,
  zoom: number,
  rotation = 0,
): Point {
  const { width, height } = rotateSize(
    mediaSize.width,
    mediaSize.height,
    rotation,
  );

  const maxPositionX = width * zoom * 0.5 - cropSize.width * 0.5;
  const maxPositionY = height * zoom * 0.5 - cropSize.height * 0.5;

  return {
    x: clamp(position.x, -maxPositionX, maxPositionX),
    y: clamp(position.y, -maxPositionY, maxPositionY),
  };
}

function getCroppedArea(
  crop: Point,
  mediaSize: MediaSize,
  cropSize: Size,
  aspect: number,
  zoom: number,
  rotation = 0,
  allowOverflow = false,
): { croppedAreaPercentages: Area; croppedAreaPixels: Area } {
  const onAreaLimit = !allowOverflow
    ? (max: number, value: number) => Math.min(max, Math.max(0, value))
    : (_max: number, value: number) => value;

  const mediaBBoxSize = rotateSize(mediaSize.width, mediaSize.height, rotation);
  const mediaNaturalBBoxSize = rotateSize(
    mediaSize.naturalWidth,
    mediaSize.naturalHeight,
    rotation,
  );

  const croppedAreaPercentages: Area = {
    x: onAreaLimit(
      100,
      (((mediaBBoxSize.width - cropSize.width / zoom) / 2 - crop.x / zoom) /
        mediaBBoxSize.width) *
        100,
    ),
    y: onAreaLimit(
      100,
      (((mediaBBoxSize.height - cropSize.height / zoom) / 2 - crop.y / zoom) /
        mediaBBoxSize.height) *
        100,
    ),
    width: onAreaLimit(
      100,
      ((cropSize.width / mediaBBoxSize.width) * 100) / zoom,
    ),
    height: onAreaLimit(
      100,
      ((cropSize.height / mediaBBoxSize.height) * 100) / zoom,
    ),
  };

  const widthInPixels = Math.round(
    onAreaLimit(
      mediaNaturalBBoxSize.width,
      (croppedAreaPercentages.width * mediaNaturalBBoxSize.width) / 100,
    ),
  );
  const heightInPixels = Math.round(
    onAreaLimit(
      mediaNaturalBBoxSize.height,
      (croppedAreaPercentages.height * mediaNaturalBBoxSize.height) / 100,
    ),
  );
  const isImageWiderThanHigh =
    mediaNaturalBBoxSize.width >= mediaNaturalBBoxSize.height * aspect;

  const sizePixels: Size = isImageWiderThanHigh
    ? {
        width: Math.round(heightInPixels * aspect),
        height: heightInPixels,
      }
    : {
        width: widthInPixels,
        height: Math.round(widthInPixels / aspect),
      };

  const croppedAreaPixels: Area = {
    ...sizePixels,
    x: Math.round(
      onAreaLimit(
        mediaNaturalBBoxSize.width - sizePixels.width,
        (croppedAreaPercentages.x * mediaNaturalBBoxSize.width) / 100,
      ),
    ),
    y: Math.round(
      onAreaLimit(
        mediaNaturalBBoxSize.height - sizePixels.height,
        (croppedAreaPercentages.y * mediaNaturalBBoxSize.height) / 100,
      ),
    ),
  };

  return { croppedAreaPercentages, croppedAreaPixels };
}

interface StoreState {
  crop: Point;
  zoom: number;
  rotation: number;
  mediaSize: MediaSize | null;
  cropSize: Size | null;
  isDragging: boolean;
  isWheelZooming: boolean;
}

interface CropperState extends StoreState {
  aspectRatio: number;
}

interface CropperStoreContext {
  isCropControlled: boolean;
  isZoomControlled: boolean;
  isRotationControlled: boolean;
  onCropChange: (crop: Point) => void;
  onCropSizeChange: (cropSize: Size) => void;
  onCropAreaChange: (croppedArea: Area, croppedAreaPixels: Area) => void;
  onCropComplete: (croppedArea: Area, croppedAreaPixels: Area) => void;
  onZoomChange: (zoom: number) => void;
  onRotationChange: (rotation: number) => void;
  onMediaLoaded: (mediaSize: MediaSize) => void;
  onInteractionStart: () => void;
  onInteractionEnd: () => void;
}

const selectors = {
  crop: (state: CropperState) => state.crop,
  zoom: (state: CropperState) => state.zoom,
  rotation: (state: CropperState) => state.rotation,
  mediaSize: (state: CropperState) => state.mediaSize,
  cropSize: (state: CropperState) => state.cropSize,
};

type Transform = Pick<StoreState, "crop" | "zoom" | "rotation">;

const CROP_AREA_KEYS = [
  "crop",
  "zoom",
  "rotation",
  "mediaSize",
  "cropSize",
] as const;

type CropperStore = ReturnType<typeof createCropperStore>;

function createCropperStore(state: CropperState) {
  const store = new ReactStore<
    CropperState,
    CropperStoreContext,
    typeof selectors
  >(
    state,
    {
      isCropControlled: false,
      isZoomControlled: false,
      isRotationControlled: false,
      onCropChange: NOOP,
      onCropSizeChange: NOOP,
      onCropAreaChange: NOOP,
      onCropComplete: NOOP,
      onZoomChange: NOOP,
      onRotationChange: NOOP,
      onMediaLoaded: NOOP,
      onInteractionStart: NOOP,
      onInteractionEnd: NOOP,
    },
    selectors,
  );

  function setContext(context: Partial<CropperStoreContext>) {
    Object.assign(store.context, context);
  }

  function getCroppedAreaFromState() {
    const { crop, mediaSize, cropSize, zoom, rotation, aspectRatio } =
      store.state;
    if (!mediaSize?.width || !cropSize?.width) return null;
    return getCroppedArea(
      crop,
      mediaSize,
      cropSize,
      aspectRatio,
      zoom,
      rotation,
    );
  }

  function setTransform(changes: Partial<Transform>) {
    const { state, context } = store;
    const next: Partial<Transform> = {};

    if (
      changes.crop &&
      (state.crop.x !== changes.crop.x || state.crop.y !== changes.crop.y)
    ) {
      context.onCropChange(changes.crop);
      if (!context.isCropControlled) next.crop = changes.crop;
    }
    if (changes.zoom !== undefined && state.zoom !== changes.zoom) {
      context.onZoomChange(changes.zoom);
      if (!context.isZoomControlled) next.zoom = changes.zoom;
    }
    if (changes.rotation !== undefined && state.rotation !== changes.rotation) {
      context.onRotationChange(changes.rotation);
      if (!context.isRotationControlled) next.rotation = changes.rotation;
    }

    if (Object.keys(next).length > 0) {
      store.setState({ ...store.state, ...next });
    }
  }

  function clampCrop() {
    const { crop, mediaSize, cropSize, zoom, rotation } = store.state;
    if (!cropSize?.width || !mediaSize?.width) return;

    const newPosition = onPositionClamp(
      crop,
      mediaSize,
      cropSize,
      zoom,
      rotation,
    );

    if (
      Math.abs(newPosition.x - crop.x) > 0.001 ||
      Math.abs(newPosition.y - crop.y) > 0.001
    ) {
      setTransform({ crop: newPosition });
    }
  }

  function setIsDragging(isDragging: boolean) {
    if (store.state.isDragging === isDragging) return;
    store.set("isDragging", isDragging);

    if (isDragging) {
      store.context.onInteractionStart();
      return;
    }

    store.context.onInteractionEnd();
    const croppedArea = getCroppedAreaFromState();
    if (croppedArea) {
      store.context.onCropComplete(
        croppedArea.croppedAreaPercentages,
        croppedArea.croppedAreaPixels,
      );
    }
  }

  function setMediaSize(mediaSize: MediaSize, isNewMedia: boolean) {
    const previousMediaSize = store.state.mediaSize;
    if (
      !isNewMedia &&
      previousMediaSize?.width === mediaSize.width &&
      previousMediaSize.height === mediaSize.height &&
      previousMediaSize.naturalWidth === mediaSize.naturalWidth &&
      previousMediaSize.naturalHeight === mediaSize.naturalHeight
    ) {
      return;
    }
    store.set("mediaSize", mediaSize);
    store.context.onMediaLoaded(mediaSize);
  }

  function setCropSize(cropSize: Size) {
    const previousCropSize = store.state.cropSize;
    if (
      previousCropSize?.width === cropSize.width &&
      previousCropSize.height === cropSize.height
    ) {
      return;
    }
    store.set("cropSize", cropSize);
    store.context.onCropSizeChange(cropSize);
  }

  return Object.assign(store, {
    setContext,
    getCroppedAreaFromState,
    setTransform,
    clampCrop,
    setIsDragging,
    setMediaSize,
    setCropSize,
  });
}

const StoreContext = React.createContext<CropperStore | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function useCropper<T>(selector: (state: StoreState) => T): T {
  const store = useStoreContext("useCropper");
  return useStore(store, selector);
}

type RootElement = HTMLDivElement;

interface CropperContextValue {
  aspectRatio: number;
  minZoom: number;
  maxZoom: number;
  zoomSpeed: number;
  keyboardStep: number;
  shape: Shape;
  objectFit: ObjectFit;
  rootRef: React.RefObject<RootElement | null>;
  allowOverflow: boolean;
  preventScrollZoom: boolean;
  withGrid: boolean;
}

const CropperContext = React.createContext<CropperContextValue | null>(null);

function useCropperContext(consumerName: string) {
  const context = React.useContext(CropperContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface CropperProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  crop?: Point;
  zoom?: number;
  minZoom?: number;
  maxZoom?: number;
  zoomSpeed?: number;
  rotation?: number;
  keyboardStep?: number;
  aspectRatio?: number;
  shape?: Shape;
  objectFit?: ObjectFit;
  allowOverflow?: boolean;
  preventScrollZoom?: boolean;
  withGrid?: boolean;
  onCropChange?: (crop: Point) => void;
  onCropSizeChange?: (cropSize: Size) => void;
  onCropAreaChange?: (croppedArea: Area, croppedAreaPixels: Area) => void;
  onCropComplete?: (croppedArea: Area, croppedAreaPixels: Area) => void;
  onZoomChange?: (zoom: number) => void;
  onRotationChange?: (rotation: number) => void;
  onMediaLoaded?: (mediaSize: MediaSize) => void;
  onInteractionStart?: () => void;
  onInteractionEnd?: () => void;
  onWheelZoom?: (event: WheelEvent) => void;
}

function Cropper(props: CropperProps) {
  const {
    crop = { x: 0, y: 0 },
    zoom = 1,
    minZoom = 1,
    maxZoom = 3,
    zoomSpeed = 1,
    rotation = 0,
    keyboardStep = 1,
    aspectRatio = 4 / 3,
    shape = "rectangle",
    objectFit = "contain",
    allowOverflow = false,
    preventScrollZoom = false,
    withGrid = false,
    onCropChange,
    onCropSizeChange,
    onCropAreaChange,
    onCropComplete,
    onZoomChange,
    onRotationChange,
    onMediaLoaded,
    onInteractionStart,
    onInteractionEnd,
    className,
    render,
    ...rootProps
  } = props;

  const [store] = React.useState(() =>
    createCropperStore({
      crop,
      zoom,
      rotation,
      aspectRatio,
      mediaSize: null,
      cropSize: null,
      isDragging: false,
      isWheelZooming: false,
    }),
  );

  const isCropControlled = props.crop !== undefined;
  const isZoomControlled = props.zoom !== undefined;
  const isRotationControlled = props.rotation !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isCropControlled,
      isZoomControlled,
      isRotationControlled,
      onCropChange: onCropChange ?? NOOP,
      onCropSizeChange: onCropSizeChange ?? NOOP,
      onCropAreaChange: onCropAreaChange ?? NOOP,
      onCropComplete: onCropComplete ?? NOOP,
      onZoomChange: onZoomChange ?? NOOP,
      onRotationChange: onRotationChange ?? NOOP,
      onMediaLoaded: onMediaLoaded ?? NOOP,
      onInteractionStart: onInteractionStart ?? NOOP,
      onInteractionEnd: onInteractionEnd ?? NOOP,
    });
  });

  useIsoLayoutEffect(() => {
    if (props.crop === undefined) return;
    const { crop } = store.state;
    if (crop.x === props.crop.x && crop.y === props.crop.y) return;
    store.set("crop", props.crop);
  }, [store, props.crop]);

  useIsoLayoutEffect(() => {
    if (props.zoom === undefined) return;
    store.set("zoom", props.zoom);
  }, [store, props.zoom]);

  useIsoLayoutEffect(() => {
    if (props.rotation === undefined) return;
    store.set("rotation", props.rotation);
  }, [store, props.rotation]);

  useIsoLayoutEffect(() => {
    store.set("aspectRatio", aspectRatio);
  }, [store, aspectRatio]);

  const rootRef = React.useRef<RootElement | null>(null);
  const cropAreaFrame = useAnimationFrame();
  const clampFrame = useAnimationFrame();

  useIsoLayoutEffect(() => {
    let previousState = store.state;

    return store.subscribe((state) => {
      const hasChanged = CROP_AREA_KEYS.some(
        (key) => !Object.is(previousState[key], state[key]),
      );
      previousState = state;
      if (!hasChanged || cropAreaFrame.currentId !== null) return;

      cropAreaFrame.request(() => {
        const croppedArea = store.getCroppedAreaFromState();
        if (croppedArea) {
          store.context.onCropAreaChange(
            croppedArea.croppedAreaPercentages,
            croppedArea.croppedAreaPixels,
          );
        }
      });
    });
  }, [store, cropAreaFrame]);

  useIsoLayoutEffect(() => {
    if (props.zoom === undefined && props.rotation === undefined) return;
    if (!rootRef.current) return;

    clampFrame.request(() => {
      if (allowOverflow) return;
      store.clampCrop();
    });
  }, [store, clampFrame, props.zoom, props.rotation, allowOverflow]);

  const contextValue = React.useMemo<CropperContextValue>(
    () => ({
      minZoom,
      maxZoom,
      zoomSpeed,
      keyboardStep,
      aspectRatio,
      shape,
      objectFit,
      preventScrollZoom,
      allowOverflow,
      withGrid,
      rootRef,
    }),
    [
      minZoom,
      maxZoom,
      zoomSpeed,
      keyboardStep,
      aspectRatio,
      shape,
      objectFit,
      preventScrollZoom,
      allowOverflow,
      withGrid,
    ],
  );

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn("cn-cropper", className),
        children: <CropperImpl {...rootProps} />,
      },
      {},
    ),
    render,
    state: {
      slot: "cropper-wrapper",
    },
  });

  return (
    <StoreContext.Provider value={store}>
      <CropperContext.Provider value={contextValue}>
        {element}
      </CropperContext.Provider>
    </StoreContext.Provider>
  );
}

interface CropperImplProps extends CropperProps {
  onWheelZoom?: (event: WheelEvent) => void;
}

function CropperImpl({
  onWheelZoom: onWheelZoomProp,
  onKeyUp: onKeyUpProp,
  onKeyDown: onKeyDownProp,
  onMouseDown: onMouseDownProp,
  onTouchStart: onTouchStartProp,
  className,
  render,
  ref,
  ...props
}: CropperImplProps) {
  const context = useCropperContext(ROOT_IMPL_NAME);
  const store = useStoreContext(ROOT_IMPL_NAME);
  const crop = useStore(store, selectors.crop);
  const zoom = useStore(store, selectors.zoom);
  const rotation = useStore(store, selectors.rotation);
  const mediaSize = useStore(store, selectors.mediaSize);
  const cropSize = useStore(store, selectors.cropSize);

  const propsRef = useValueAsRef({
    onWheelZoom: onWheelZoomProp,
    onKeyUp: onKeyUpProp,
    onKeyDown: onKeyDownProp,
    onMouseDown: onMouseDownProp,
    onTouchStart: onTouchStartProp,
  });

  const composedRef = useMergedRefs(ref, context.rootRef);
  const dragStartPositionRef = React.useRef<Point>({ x: 0, y: 0 });
  const dragStartCropRef = React.useRef<Point>({ x: 0, y: 0 });
  const lastPinchDistanceRef = React.useRef(0);
  const lastPinchRotationRef = React.useRef(0);
  const dragFrame = useAnimationFrame();
  const pinchFrame = useAnimationFrame();
  const recomputeFrame = useAnimationFrame();
  const wheelTimeout = useTimeout();
  const isTouchingRef = React.useRef(false);
  const isPointerDownRef = React.useRef(false);
  const gestureZoomStartRef = React.useRef(0);
  const gestureRotationStartRef = React.useRef(0);

  const onRefsCleanup = React.useCallback(() => {
    dragFrame.cancel();
    pinchFrame.cancel();
    wheelTimeout.clear();
    isTouchingRef.current = false;
  }, [dragFrame, pinchFrame, wheelTimeout]);

  const getMousePoint = React.useCallback(
    (event: MouseEvent | React.MouseEvent) => ({
      x: event.clientX,
      y: event.clientY,
    }),
    [],
  );

  const getTouchPoint = React.useCallback(
    (touch: Touch | React.Touch) => ({
      x: touch.clientX,
      y: touch.clientY,
    }),
    [],
  );

  const getPointOnContent = React.useCallback(
    ({ x, y }: Point): Point => {
      if (!context.rootRef?.current) {
        return { x: 0, y: 0 };
      }
      const contentRect = context.rootRef.current.getBoundingClientRect();
      return {
        x: contentRect.width / 2 - (x - contentRect.left),
        y: contentRect.height / 2 - (y - contentRect.top),
      };
    },
    [context.rootRef],
  );

  const getPointOnMedia = React.useCallback(
    ({ x, y }: Point) => {
      return {
        x: (x + crop.x) / zoom,
        y: (y + crop.y) / zoom,
      };
    },
    [crop, zoom],
  );

  const onZoomChange = React.useCallback(
    (newZoom: number, point: Point, shouldUpdatePosition = true) => {
      if (!cropSize || !mediaSize) return;

      const clampedZoom = clamp(newZoom, context.minZoom, context.maxZoom);

      if (shouldUpdatePosition) {
        const zoomPoint = getPointOnContent(point);
        const zoomTarget = getPointOnMedia(zoomPoint);
        const requestedPosition = {
          x: zoomTarget.x * clampedZoom - zoomPoint.x,
          y: zoomTarget.y * clampedZoom - zoomPoint.y,
        };

        const newPosition = !context.allowOverflow
          ? onPositionClamp(
              requestedPosition,
              mediaSize,
              cropSize,
              clampedZoom,
              rotation,
            )
          : requestedPosition;

        store.setTransform({ crop: newPosition, zoom: clampedZoom });
      } else {
        store.setTransform({ zoom: clampedZoom });
      }

      recomputeFrame.request(() => {
        if (!context.allowOverflow) store.clampCrop();
      });
    },
    [
      cropSize,
      mediaSize,
      context.minZoom,
      context.maxZoom,
      context.allowOverflow,
      getPointOnContent,
      getPointOnMedia,
      rotation,
      store,
      recomputeFrame,
    ],
  );

  const onDragStart = React.useCallback(
    ({ x, y }: Point) => {
      dragStartPositionRef.current = { x, y };
      dragStartCropRef.current = { ...crop };
      isPointerDownRef.current = true;
      wheelTimeout.clear();
      store.set("isWheelZooming", false);
      store.setIsDragging(true);
    },
    [crop, store, wheelTimeout],
  );

  const onDrag = React.useCallback(
    ({ x, y }: Point) => {
      dragFrame.request(() => {
        const { cropSize, mediaSize, zoom, rotation } = store.state;
        if (!cropSize?.width || !mediaSize?.width) return;
        if (x === undefined || y === undefined) return;

        const offsetX = x - dragStartPositionRef.current.x;
        const offsetY = y - dragStartPositionRef.current.y;

        if (Math.abs(offsetX) < 2 && Math.abs(offsetY) < 2) {
          return;
        }

        const requestedPosition = {
          x: dragStartCropRef.current.x + offsetX,
          y: dragStartCropRef.current.y + offsetY,
        };

        const newPosition = !context.allowOverflow
          ? onPositionClamp(
              requestedPosition,
              mediaSize,
              cropSize,
              zoom,
              rotation,
            )
          : requestedPosition;

        const currentCrop = store.select("crop");
        if (
          Math.abs(newPosition.x - currentCrop.x) > 1 ||
          Math.abs(newPosition.y - currentCrop.y) > 1
        ) {
          store.setTransform({ crop: newPosition });
        }
      });
    },
    [dragFrame, context.allowOverflow, store],
  );

  const onMouseMove = React.useCallback(
    (event: MouseEvent) => onDrag(getMousePoint(event)),
    [getMousePoint, onDrag],
  );

  const onTouchMove = React.useCallback(
    (event: TouchEvent) => {
      event.preventDefault();
      if (event.touches.length === 2) {
        const [firstTouch, secondTouch] = event.touches ?? [];
        if (firstTouch && secondTouch) {
          const pointA = getTouchPoint(firstTouch);
          const pointB = getTouchPoint(secondTouch);
          const center = getCenter(pointA, pointB);
          onDrag(center);

          pinchFrame.request(() => {
            const { zoom, rotation } = store.state;
            const distance = getDistanceBetweenPoints(pointA, pointB);
            const distanceRatio = distance / lastPinchDistanceRef.current;

            if (Math.abs(distanceRatio - 1) > 0.01) {
              const newZoom = zoom * distanceRatio;
              onZoomChange(newZoom, center, false);
              lastPinchDistanceRef.current = distance;
            }

            const rotationAngle = getRotationBetweenPoints(pointA, pointB);
            const rotationDiff = rotationAngle - lastPinchRotationRef.current;

            if (Math.abs(rotationDiff) > 0.5) {
              const newRotation = rotation + rotationDiff;
              store.setTransform({ rotation: newRotation });
              lastPinchRotationRef.current = rotationAngle;
            }
          });
        }
      } else if (event.touches.length === 1) {
        const firstTouch = event.touches[0];
        if (firstTouch) {
          onDrag(getTouchPoint(firstTouch));
        }
      }
    },
    [getTouchPoint, onDrag, pinchFrame, onZoomChange, store],
  );

  const onGestureChange = React.useCallback(
    (event: GestureEvent) => {
      event.preventDefault();
      if (isTouchingRef.current) {
        return;
      }

      const point = { x: event.clientX, y: event.clientY };
      const newZoom = gestureZoomStartRef.current - 1 + event.scale;
      onZoomChange(newZoom, point, true);

      const newRotation = gestureRotationStartRef.current + event.rotation;
      store.setTransform({ rotation: newRotation });
    },
    [onZoomChange, store],
  );

  const onGestureEnd = React.useCallback(
    function onGestureEndListener() {
      ownerDocument(context.rootRef.current).removeEventListener(
        "gesturechange",
        onGestureChange as EventListener,
      );
      ownerDocument(context.rootRef.current).removeEventListener(
        "gestureend",
        onGestureEndListener,
      );
    },
    [onGestureChange, context.rootRef],
  );

  const onGestureStart = React.useCallback(
    (event: GestureEvent) => {
      event.preventDefault();
      ownerDocument(context.rootRef.current).addEventListener(
        "gesturechange",
        onGestureChange as EventListener,
      );
      ownerDocument(context.rootRef.current).addEventListener(
        "gestureend",
        onGestureEnd,
      );
      gestureZoomStartRef.current = zoom;
      gestureRotationStartRef.current = rotation;
    },
    [zoom, rotation, onGestureChange, onGestureEnd, context.rootRef],
  );

  const onSafariZoomPrevent = React.useCallback(
    (event: Event) => event.preventDefault(),
    [],
  );

  const onEventsCleanup = React.useCallback(() => {
    ownerDocument(context.rootRef.current).removeEventListener(
      "mousemove",
      onMouseMove,
    );
    ownerDocument(context.rootRef.current).removeEventListener(
      "touchmove",
      onTouchMove,
    );
    ownerDocument(context.rootRef.current).removeEventListener(
      "gesturechange",
      onGestureChange as EventListener,
    );
    ownerDocument(context.rootRef.current).removeEventListener(
      "gestureend",
      onGestureEnd,
    );
  }, [
    onMouseMove,
    onTouchMove,
    onGestureChange,
    onGestureEnd,
    context.rootRef,
  ]);

  const onDragStopped = React.useCallback(
    function onDragStoppedListener() {
      isTouchingRef.current = false;
      isPointerDownRef.current = false;
      store.setIsDragging(false);
      onRefsCleanup();
      ownerDocument(context.rootRef.current).removeEventListener(
        "mouseup",
        onDragStoppedListener,
      );
      ownerDocument(context.rootRef.current).removeEventListener(
        "touchend",
        onDragStoppedListener,
      );
      ownerDocument(context.rootRef.current).removeEventListener(
        "touchcancel",
        onDragStoppedListener,
      );
      onEventsCleanup();
    },
    [store, onEventsCleanup, onRefsCleanup, context.rootRef],
  );

  const getWheelDelta = React.useCallback((event: WheelEvent) => {
    let deltaX = event.deltaX;
    let deltaY = event.deltaY;
    let deltaZ = event.deltaZ;

    if (event.deltaMode === 1) {
      deltaX *= 16;
      deltaY *= 16;
      deltaZ *= 16;
    } else if (event.deltaMode === 2) {
      deltaX *= 400;
      deltaY *= 400;
      deltaZ *= 400;
    }

    return { deltaX, deltaY, deltaZ };
  }, []);

  const onWheelZoom = React.useCallback(
    (event: WheelEvent) => {
      propsRef.current.onWheelZoom?.(event);
      if (event.defaultPrevented) return;

      event.preventDefault();
      const point = getMousePoint(event);
      const { deltaY } = getWheelDelta(event);
      const newZoom = zoom - (deltaY * context.zoomSpeed) / 200;
      onZoomChange(newZoom, point, true);

      if (isPointerDownRef.current) return;

      store.set("isWheelZooming", true);
      store.setIsDragging(true);

      wheelTimeout.start(250, () => {
        store.set("isWheelZooming", false);
        store.setIsDragging(false);
      });
    },
    [
      propsRef,
      getMousePoint,
      zoom,
      context.zoomSpeed,
      onZoomChange,
      getWheelDelta,
      store,
      wheelTimeout,
    ],
  );

  const onKeyUp = React.useCallback(
    (event: React.KeyboardEvent<RootElement>) => {
      propsRef.current.onKeyUp?.(event);
      if (event.defaultPrevented) return;

      const arrowKeys = new Set([
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
      ]);

      if (arrowKeys.has(event.key)) {
        event.preventDefault();
        store.setIsDragging(false);
      }
    },
    [propsRef, store],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<RootElement>) => {
      propsRef.current.onKeyDown?.(event);
      if (event.defaultPrevented || !cropSize || !mediaSize) return;

      let step = context.keyboardStep;
      if (event.shiftKey) {
        step *= 0.2;
      }

      const keyCallbacks: Record<string, () => Point> = {
        ArrowUp: () => ({ ...crop, y: crop.y - step }),
        ArrowDown: () => ({ ...crop, y: crop.y + step }),
        ArrowLeft: () => ({ ...crop, x: crop.x - step }),
        ArrowRight: () => ({ ...crop, x: crop.x + step }),
      } as const;

      const callback = keyCallbacks[event.key];
      if (!callback) return;

      event.preventDefault();

      let newCrop = callback();

      if (!context.allowOverflow) {
        newCrop = onPositionClamp(newCrop, mediaSize, cropSize, zoom, rotation);
      }

      wheelTimeout.clear();
      store.set("isWheelZooming", false);
      store.setIsDragging(true);

      store.setTransform({ crop: newCrop });
    },
    [
      propsRef,
      cropSize,
      mediaSize,
      context.keyboardStep,
      context.allowOverflow,
      crop,
      zoom,
      rotation,
      store,
      wheelTimeout,
    ],
  );

  const onMouseDown = React.useCallback(
    (event: React.MouseEvent<RootElement>) => {
      propsRef.current.onMouseDown?.(event);
      if (event.defaultPrevented) return;

      event.preventDefault();
      ownerDocument(context.rootRef.current).addEventListener(
        "mousemove",
        onMouseMove,
      );
      ownerDocument(context.rootRef.current).addEventListener(
        "mouseup",
        onDragStopped,
      );
      onDragStart(getMousePoint(event));
    },
    [
      propsRef,
      getMousePoint,
      onDragStart,
      onDragStopped,
      onMouseMove,
      context.rootRef,
    ],
  );

  const onTouchStart = React.useCallback(
    (event: React.TouchEvent<RootElement>) => {
      propsRef.current.onTouchStart?.(event);
      if (event.defaultPrevented) return;

      isTouchingRef.current = true;
      ownerDocument(context.rootRef.current).addEventListener(
        "touchmove",
        onTouchMove,
        { passive: false },
      );
      ownerDocument(context.rootRef.current).addEventListener(
        "touchend",
        onDragStopped,
      );
      ownerDocument(context.rootRef.current).addEventListener(
        "touchcancel",
        onDragStopped,
      );

      if (event.touches.length === 2) {
        const [firstTouch, secondTouch] = event.touches
          ? Array.from(event.touches)
          : [];
        if (firstTouch && secondTouch) {
          const pointA = getTouchPoint(firstTouch);
          const pointB = getTouchPoint(secondTouch);
          lastPinchDistanceRef.current = getDistanceBetweenPoints(
            pointA,
            pointB,
          );
          lastPinchRotationRef.current = getRotationBetweenPoints(
            pointA,
            pointB,
          );
          onDragStart(getCenter(pointA, pointB));
        }
      } else if (event.touches.length === 1) {
        const firstTouch = event.touches[0];
        if (firstTouch) {
          onDragStart(getTouchPoint(firstTouch));
        }
      }
    },
    [
      propsRef,
      onDragStopped,
      onTouchMove,
      getTouchPoint,
      onDragStart,
      context.rootRef,
    ],
  );

  React.useEffect(() => {
    const content = context.rootRef?.current;
    if (!content) return;

    if (!context.preventScrollZoom) {
      content.addEventListener("wheel", onWheelZoom, { passive: false });
    }

    content.addEventListener("gesturestart", onSafariZoomPrevent);
    content.addEventListener("gesturestart", onGestureStart as EventListener);

    return () => {
      if (!context.preventScrollZoom) {
        content.removeEventListener("wheel", onWheelZoom);
      }
      content.removeEventListener("gesturestart", onSafariZoomPrevent);
      content.removeEventListener(
        "gesturestart",
        onGestureStart as EventListener,
      );
    };
  }, [
    context.rootRef,
    context.preventScrollZoom,
    onWheelZoom,
    onSafariZoomPrevent,
    onGestureStart,
  ]);

  React.useEffect(() => onRefsCleanup, [onRefsCleanup]);

  return useRender({
    defaultTagName: "div",
    props: {
      tabIndex: 0,
      className: cn("cn-cropper-impl", className),
      onKeyUp,
      onKeyDown,
      onMouseDown,
      onTouchStart,
      ...props,
    },
    render,
    ref: composedRef,
    state: {
      slot: "cropper",
    },
  });
}

const cropperMediaVariants = cva("cn-cropper-media", {
  variants: {
    objectFit: {
      contain: "cn-cropper-media-object-fit-contain",
      cover: "cn-cropper-media-object-fit-cover",
      "horizontal-cover": "cn-cropper-media-object-fit-horizontal-cover",
      "vertical-cover": "cn-cropper-media-object-fit-vertical-cover",
    },
  },
  defaultVariants: {
    objectFit: "contain",
  },
});

interface UseMediaComputationProps<
  T extends HTMLImageElement | HTMLVideoElement,
> {
  mediaRef: React.RefObject<T | null>;
  context: CropperContextValue;
  objectFit: ObjectFit;
  store: CropperStore;
  rotation: number;
  getNaturalDimensions: (media: T) => Size;
}

function useMediaComputation<T extends HTMLImageElement | HTMLVideoElement>({
  mediaRef,
  context,
  objectFit,
  store,
  rotation,
  getNaturalDimensions,
}: UseMediaComputationProps<T>) {
  const clampFrame = useAnimationFrame();

  const computeSizes = React.useCallback(
    (isNewMedia = false) => {
      const media = mediaRef.current;
      const content = context.rootRef.current;
      if (!media || !content) return;

      const isVisible = content.offsetWidth > 0 && content.offsetHeight > 0;
      // A rect is scaled while a dialog animates open, and `clientWidth` rounds.
      // A hidden element's computed size can be a percentage.
      const contentStyle = getComputedStyle(content);
      const contentSize = {
        width: isVisible ? Number.parseFloat(contentStyle.width) : 0,
        height: isVisible ? Number.parseFloat(contentStyle.height) : 0,
      };
      const containerAspect = contentSize.width / contentSize.height;
      const { width: naturalWidth, height: naturalHeight } =
        getNaturalDimensions(media);
      const isScaledDown =
        media.offsetWidth < naturalWidth || media.offsetHeight < naturalHeight;
      const mediaAspect = naturalWidth / naturalHeight;

      let renderedMediaSize: Size;

      if (objectFit === "cover" || isScaledDown) {
        const objectFitCallbacks = {
          contain: () =>
            containerAspect > mediaAspect
              ? {
                  width: contentSize.height * mediaAspect,
                  height: contentSize.height,
                }
              : {
                  width: contentSize.width,
                  height: contentSize.width / mediaAspect,
                },
          "horizontal-cover": () => ({
            width: contentSize.width,
            height: contentSize.width / mediaAspect,
          }),
          "vertical-cover": () => ({
            width: contentSize.height * mediaAspect,
            height: contentSize.height,
          }),
          cover: () =>
            containerAspect > mediaAspect
              ? {
                  width: contentSize.width,
                  height: contentSize.width / mediaAspect,
                }
              : {
                  width: contentSize.height * mediaAspect,
                  height: contentSize.height,
                },
        } as const;

        const callback = objectFitCallbacks[objectFit];
        renderedMediaSize = callback
          ? callback()
          : containerAspect > mediaAspect
            ? {
                width: contentSize.height * mediaAspect,
                height: contentSize.height,
              }
            : {
                width: contentSize.width,
                height: contentSize.width / mediaAspect,
              };
      } else {
        renderedMediaSize = {
          width: media.offsetWidth,
          height: media.offsetHeight,
        };
      }

      const mediaSize: MediaSize = {
        ...renderedMediaSize,
        naturalWidth,
        naturalHeight,
      };

      store.setMediaSize(mediaSize, isNewMedia);

      const cropSize = getCropSize(
        mediaSize.width,
        mediaSize.height,
        contentSize.width,
        contentSize.height,
        context.aspectRatio,
        rotation,
      );

      store.setCropSize(cropSize);

      clampFrame.request(() => {
        if (!context.allowOverflow) store.clampCrop();
      });

      return { mediaSize, cropSize };
    },
    [
      mediaRef,
      context.aspectRatio,
      context.rootRef,
      context.allowOverflow,
      objectFit,
      store,
      clampFrame,
      rotation,
      getNaturalDimensions,
    ],
  );

  return { computeSizes };
}

interface CropperImageProps
  extends
    React.ComponentProps<"img">,
    useRender.ComponentProps<"img">,
    VariantProps<typeof cropperMediaVariants> {
  snapPixels?: boolean;
}

function CropperImage({
  className,
  style,
  render,
  ref,
  onLoad,
  objectFit,
  snapPixels = false,
  ...props
}: CropperImageProps) {
  const context = useCropperContext(IMAGE_NAME);
  const store = useStoreContext(IMAGE_NAME);
  const mediaObjectFit = objectFit ?? context.objectFit;
  const mediaSize = useStore(store, selectors.mediaSize);
  const crop = useStore(store, selectors.crop);
  const zoom = useStore(store, selectors.zoom);
  const rotation = useStore(store, selectors.rotation);

  const resizeIdleCallback = useIdleCallback();
  const imageRef = React.useRef<HTMLImageElement>(null);
  const composedRef = useMergedRefs(ref, imageRef);

  const getNaturalDimensions = React.useCallback(
    (image: HTMLImageElement) => ({
      width: image.naturalWidth,
      height: image.naturalHeight,
    }),
    [],
  );

  const { computeSizes } = useMediaComputation({
    mediaRef: imageRef,
    context,
    objectFit: mediaObjectFit,
    store,
    rotation,
    getNaturalDimensions,
  });

  const onLoadRef = useValueAsRef(onLoad);

  const onMediaLoad = React.useCallback(() => {
    const image = imageRef.current;
    if (!image) return;

    computeSizes(true);

    onLoadRef.current?.(
      new Event("load") as unknown as React.SyntheticEvent<HTMLImageElement>,
    );
  }, [computeSizes, onLoadRef]);

  React.useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth > 0) {
      onMediaLoad();
    }
  }, [onMediaLoad]);

  React.useEffect(() => {
    const content = context.rootRef?.current;
    if (!content) return;

    function onResize() {
      const image = imageRef.current;
      if (image?.complete && image.naturalWidth > 0) {
        computeSizes();
      }
    }

    if (typeof ResizeObserver !== "undefined") {
      let isFirstResize = true;
      const resizeObserver = new ResizeObserver(() => {
        if (isFirstResize) {
          isFirstResize = false;
          return;
        }

        resizeIdleCallback.start(onResize);
      });

      resizeObserver.observe(content);

      return () => {
        resizeObserver.disconnect();
        resizeIdleCallback.clear();
      };
    } else {
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
      };
    }
  }, [context.rootRef, computeSizes, resizeIdleCallback]);

  return useRender({
    defaultTagName: "img",
    props: {
      className: cn(
        cropperMediaVariants({
          objectFit: mediaObjectFit,
          className,
        }),
      ),
      style: {
        transform: snapPixels
          ? `translate(${snapToDevicePixel(crop.x)}px, ${snapToDevicePixel(crop.y)}px) rotate(${rotation}deg) scale(${zoom})`
          : `translate(${crop.x}px, ${crop.y}px) rotate(${rotation}deg) scale(${zoom})`,
        ...(mediaObjectFit === "cover" &&
          mediaSize && { width: mediaSize.width, height: mediaSize.height }),
        ...style,
      },
      onLoad: onMediaLoad,
      ...props,
    },
    render,
    ref: composedRef,
    state: {
      slot: "cropper-image",
    },
  });
}

interface CropperVideoProps
  extends
    React.ComponentProps<"video">,
    useRender.ComponentProps<"video">,
    VariantProps<typeof cropperMediaVariants> {
  snapPixels?: boolean;
}

function CropperVideo({
  className,
  style,
  render,
  ref,
  onLoadedMetadata,
  objectFit,
  snapPixels = false,
  ...props
}: CropperVideoProps) {
  const context = useCropperContext(VIDEO_NAME);
  const store = useStoreContext(VIDEO_NAME);
  const mediaObjectFit = objectFit ?? context.objectFit;
  const mediaSize = useStore(store, selectors.mediaSize);
  const crop = useStore(store, selectors.crop);
  const zoom = useStore(store, selectors.zoom);
  const rotation = useStore(store, selectors.rotation);

  const resizeIdleCallback = useIdleCallback();
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const composedRef = useMergedRefs(ref, videoRef);

  const getNaturalDimensions = React.useCallback(
    (video: HTMLVideoElement) => ({
      width: video.videoWidth,
      height: video.videoHeight,
    }),
    [],
  );

  const { computeSizes } = useMediaComputation({
    mediaRef: videoRef,
    context,
    objectFit: mediaObjectFit,
    store,
    rotation,
    getNaturalDimensions,
  });

  const onMediaLoad = React.useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    computeSizes(true);

    onLoadedMetadata?.(
      new Event(
        "loadedmetadata",
      ) as unknown as React.SyntheticEvent<HTMLVideoElement>,
    );
  }, [computeSizes, onLoadedMetadata]);

  React.useEffect(() => {
    if (videoRef.current && videoRef.current.videoWidth > 0) computeSizes();
  }, [computeSizes]);

  React.useEffect(() => {
    const content = context.rootRef?.current;
    if (!content) return;

    function onResize() {
      const video = videoRef.current;
      if (video && video.videoWidth > 0 && video.videoHeight > 0) {
        computeSizes();
      }
    }

    if (typeof ResizeObserver !== "undefined") {
      let isFirstResize = true;
      const resizeObserver = new ResizeObserver(() => {
        if (isFirstResize) {
          isFirstResize = false;
          return;
        }

        resizeIdleCallback.start(onResize);
      });

      resizeObserver.observe(content);

      return () => {
        resizeObserver.disconnect();
        resizeIdleCallback.clear();
      };
    } else {
      window.addEventListener("resize", onResize);
      return () => {
        window.removeEventListener("resize", onResize);
      };
    }
  }, [context.rootRef, computeSizes, resizeIdleCallback]);

  return useRender({
    defaultTagName: "video",
    props: {
      autoPlay: true,
      playsInline: true,
      loop: true,
      muted: true,
      controls: false,
      className: cn(
        cropperMediaVariants({
          objectFit: mediaObjectFit,
          className,
        }),
      ),
      style: {
        transform: snapPixels
          ? `translate(${snapToDevicePixel(crop.x)}px, ${snapToDevicePixel(crop.y)}px) rotate(${rotation}deg) scale(${zoom})`
          : `translate(${crop.x}px, ${crop.y}px) rotate(${rotation}deg) scale(${zoom})`,
        ...(mediaObjectFit === "cover" &&
          mediaSize && { width: mediaSize.width, height: mediaSize.height }),
        ...style,
      },
      onLoadedMetadata: onMediaLoad,
      ...props,
    },
    render,
    ref: composedRef,
    state: {
      slot: "cropper-video",
    },
  });
}

const cropperAreaVariants = cva("cn-cropper-area", {
  variants: {
    shape: {
      rectangle: "",
      circle: "cn-cropper-area-shape-circle",
    },
    withGrid: {
      true: "cn-cropper-area-with-grid-true",
      false: "",
    },
  },
  defaultVariants: {
    shape: "rectangle",
    withGrid: false,
  },
});

interface CropperAreaProps
  extends
    React.ComponentProps<"div">,
    useRender.ComponentProps<"div">,
    VariantProps<typeof cropperAreaVariants> {
  snapPixels?: boolean;
}

function CropperArea({
  className,
  style,
  render,
  ref,
  snapPixels = false,
  shape,
  withGrid,
  ...props
}: CropperAreaProps) {
  const context = useCropperContext(AREA_NAME);
  const store = useStoreContext(AREA_NAME);
  const cropSize = useStore(store, selectors.cropSize);

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          cropperAreaVariants({
            shape: shape ?? context.shape,
            withGrid: withGrid ?? context.withGrid,
            className,
          }),
        ),
        style: cropSize
          ? {
              width: snapPixels ? Math.round(cropSize.width) : cropSize.width,
              height: snapPixels
                ? Math.round(cropSize.height)
                : cropSize.height,
              ...style,
            }
          : style,
      },
      props,
    ),
    render,
    ref,
    state: {
      slot: "cropper-area",
    },
  });

  if (!cropSize) return null;

  return element;
}

export {
  type Area as CropperAreaData,
  Cropper,
  CropperArea,
  CropperImage,
  type CropperProps,
  CropperVideo,
  type ObjectFit as CropperObjectFit,
  type Point as CropperPoint,
  type Shape as CropperShape,
  type Size as CropperSize,
  useCropper,
};
