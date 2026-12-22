import type {
  DndContextProps,
  DragEndEvent,
  DragOverlay,
  DropAnimation,
  UniqueIdentifier,
} from "@dnd-kit/core";
import type { SortableContextProps } from "@dnd-kit/sortable";

import type { CompositionProps, EmptyProps } from "@/types";

export interface KanbanProps<T> extends DndContextProps {
  /**
   * A record of column IDs to arrays of items for the kanban board.
   *
   * Can be an array of primitives (string, number) or objects.
   *
   * ```ts
   * // Record of arrays of primitives
   * value={{
   *   "todo": ["Task 1", "Task 2"],
   *   "done": ["Task 3"]
   * }}
   * // Record of arrays of objects
   * value={{
   *   "todo": [{ id: 1, title: "Task 1" }, { id: 2, title: "Task 2" }],
   *   "done": [{ id: 3, title: "Task 3" }]
   * }}
   * ```
   */
  value: Record<UniqueIdentifier, T[]>;

  /** The callback function that is called when items are moved between columns or reordered. */
  onValueChange?: (columns: Record<UniqueIdentifier, T[]>) => void;

  /**
   * Callback that returns a unique identifier for each kanban item.
   *
   * Required when using an array of objects.
   *
   * ```ts
   * getItemValue={(item) => item.id}
   * ```
   */
  getItemValue?: (item: T) => UniqueIdentifier;

  /**
   * Returns the name screen readers announce for an item while it's dragged.
   *
   * Falls back to the item's identifier.
   *
   * ```ts
   * getItemLabel={(item) => item.title}
   * ```
   */
  getItemLabel?: (item: T) => string;

  /**
   * Returns the name screen readers announce for a column.
   *
   * Falls back to the column's key.
   *
   * ```ts
   * getColumnLabel={(column) => columnTitles[column]}
   * ```
   */
  getColumnLabel?: (column: UniqueIdentifier) => string;

  /**
   * Event handler called when a column is moved, replacing the default reordering.
   *
   * Also called when an item is moved within its column if `onValueChange` isn't passed.
   */
  onMove?: (
    event: DragEndEvent & { activeIndex: number; overIndex: number },
  ) => void;

  /**
   * The modifiers that change the drag behavior of the kanban component.
   * @default undefined
   */
  modifiers?: DndContextProps["modifiers"];

  /**
   * The strategy to use for the columns and items.
   *
   * @default
   *
   * For `Root`, the strategy is verticalListSortingStrategy.
   *
   * For `Board`, the strategy is automatically selected based on orientation:
   * - vertical: verticalListSortingStrategy
   * - horizontal: horizontalListSortingStrategy
   */
  strategy?: SortableContextProps["strategy"];

  /**
   * The sensors that detect drag and drop interactions.
   *
   * @default
   * [
   *   useSensor(MouseSensor),
   *   useSensor(TouchSensor),
   *   useSensor(KeyboardSensor, {
   *     coordinateGetter,
   *   }),
   * ]
   */
  sensors?: DndContextProps["sensors"];

  /**
   * Specifies the orientation of the kanban board.
   *
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical";

  /**
   * The id of the kanban component.
   *
   * @default React.useId()
   */
  id?: string;

  /** Accessibility options for the kanban component. */
  accessibility?: DndContextProps["accessibility"];

  /**
   * Specifies whether the kanban component should automatically scroll during drag.
   *
   * @default false
   */
  autoScroll?: DndContextProps["autoScroll"];

  /** Specifies whether the kanban component should cancel the drop event. */
  cancelDrop?: DndContextProps["cancelDrop"];

  /** The children of the kanban component. */
  children?: DndContextProps["children"];

  /**
   * Collision detection algorithm to determine drop targets during drag operations.
   *
   * @default closestCorners with custom handling for containers
   */
  collisionDetection?: DndContextProps["collisionDetection"];

  /** Specifies the measuring configuration for the kanban component. */
  measuring?: DndContextProps["measuring"];

  /** Event handler for the drag start event. */
  onDragStart?: DndContextProps["onDragStart"];

  /** Event handler for the drag move event. */
  onDragMove?: DndContextProps["onDragMove"];

  /** Event handler for the drag over event. */
  onDragOver?: DndContextProps["onDragOver"];

  /** Event handler for the drag end event. */
  onDragEnd?: DndContextProps["onDragEnd"];

  /** Event handler for the drag cancel event. */
  onDragCancel?: DndContextProps["onDragCancel"];

  /**
   * Specifies whether to use a flat cursor style instead of grab/grabbing.
   *
   * @default false
   */
  flatCursor?: boolean;
}

export interface KanbanBoardProps extends EmptyProps<"div">, CompositionProps {
  /** The children of the kanban board. */
  children: React.ReactNode;
}

export interface KanbanColumnProps extends EmptyProps<"div">, CompositionProps {
  /**
   * The unique identifier of the column.
   *
   * Cannot be an empty string.
   */
  value: UniqueIdentifier;

  /** The children of the kanban column. */
  children: React.ReactNode;

  /**
   * Whether the column is disabled.
   *
   * @default false
   */
  disabled?: boolean;

  /**
   * Whether the column should act as a handle for dragging.
   *
   * @default false
   */
  asHandle?: boolean;
}

export interface KanbanColumnHandleProps
  extends EmptyProps<"button">, CompositionProps {}

export interface KanbanItemProps extends EmptyProps<"div">, CompositionProps {
  /**
   * The unique identifier of the item.
   *
   * Cannot be an empty string.
   */
  value: UniqueIdentifier;

  /**
   * Whether the item is disabled.
   *
   * @default false
   */
  disabled?: boolean;

  /**
   * Whether the item should act as a handle for dragging.
   *
   * @default false
   */
  asHandle?: boolean;
}

export interface KanbanItemHandleProps
  extends EmptyProps<"button">, CompositionProps {}

export interface KanbanOverlayProps extends Omit<
  React.ComponentProps<typeof DragOverlay>,
  keyof React.ComponentProps<"div">
> {
  /**
   * The container to render the overlay in.
   *
   * @default document.body
   */
  container?: Element | DocumentFragment | null;

  /**
   * The drop animation to use for the kanban component.
   *
   * @default
   * { sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0.4" } } }), }
   */
  dropAnimation?: DropAnimation;

  /**
   * The content of the overlay, or a function that receives the value and variant of the active item.
   * ```ts
   * children={<Skeleton className="size-full" />}
   * children={(params) => <div className="size-full">{params.value}</div>}
   * ```
   */
  children?:
    | React.ReactNode
    | ((params: {
        value: UniqueIdentifier;
        variant: "column" | "item";
      }) => React.ReactNode);
}
