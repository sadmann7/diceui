import type {
  CellContext,
  Column,
  ColumnDef,
  ReactTable,
  Row,
  RowData,
  TableOptions,
  TableState,
} from "@tanstack/react-table";
import type * as React from "react";

import type {
  AnyDataTableConfig,
  DataTableQueryChangeOptions,
} from "@/lib/data-table-config";
import type { DataTableFeatures } from "@/lib/data-table-features";
import type {
  ColumnFilterItem,
  ColumnSelectOption,
  ColumnSortItem,
  DataTableColumnConfig,
  DataTableFacets,
  DataTableQuery,
  JoinOperator,
} from "@/lib/data-table-types";
import type { DropdownMenuTrigger } from "@/registry/bases/radix/ui/dropdown-menu";
import type { EmptyProps } from "@/types";

export interface CreateDataTableConfigProps {
  /**
   * Prefixes every search param as `id.key`, for rendering multiple tables on the same page.
   *
   * ```ts
   * // ?tasks.page=2&tasks.status=todo
   * createDataTableConfig<Task>()({ id: "tasks", columns })
   * ```
   */
  id?: string;

  /**
   * The columns that can be filtered or sorted, keyed by column id.
   * Columns not listed can't be filtered or sorted, and an id the row type doesn't have is a type error.
   * `variant` turns on filtering, and `enableSorting: false` turns off sorting.
   *
   * ```ts
   * columns: {
   *   code: { enableSorting: false },
   *   title: { variant: "text" },
   *   status: { variant: "select" },
   * }
   * ```
   */
  columns: Record<string, DataTableColumnConfig>;

  /**
   * The sorting used when the query has none.
   *
   * @default []
   */
  defaultSorting?: ColumnSortItem[];

  /**
   * The page size used when the query has none.
   *
   * @default 10
   */
  defaultPageSize?: number;

  /**
   * The page sizes shown in the pagination.
   *
   * @default [10, 20, 30, 40, 50]
   */
  pageSizeOptions?: readonly number[];

  /**
   * The join operator used when the query has none.
   *
   * @default "and"
   */
  defaultJoinOperator?: JoinOperator;

  /**
   * Whether the global filter is on. In the URL it uses the `search` key.
   *
   * @default false
   */
  enableGlobalFilter?: boolean;
}

export interface DataTableQueryStateProps {
  /** The table config from `createDataTableConfig`. */
  config: AnyDataTableConfig;

  /** The current page, page size, sorting, filters, join operator, and global filter. */
  query: DataTableQuery;

  /**
   * Called with the next query when the user changes the table. Typed text and number filters and the global filter wait 300ms first.
   * Return a promise when the final `query` arrives later. The table shows the change as refreshing until it settles.
   * `options.replace` is `true` when the table leaves a page that no longer exists, so a router can replace the history entry.
   */
  onQueryChange: (
    query: DataTableQuery,
    options?: DataTableQueryChangeOptions,
  ) => unknown;

  /** Whether new rows for `query` are on the way. The table uses it when `isFetching` isn't passed. */
  isPending?: boolean;
}

export interface UseDataTableUrlStateProps {
  /**
   * Determines how query updates affect history.
   * `push` creates a new history entry; `replace` updates the current entry.
   *
   * @default "replace"
   */
  history?: "push" | "replace";

  /**
   * Whether the page should scroll to the top when the URL changes.
   *
   * @default false
   */
  scroll?: boolean;

  /**
   * Whether to keep URL updates client-side, avoiding server calls.
   * Set to `false` to render Server Components again with the new search params.
   *
   * @default true
   */
  shallow?: boolean;

  /**
   * Whether to leave a value out of the URL when it matches the config's default.
   *
   * @default true
   */
  clearOnDefault?: boolean;
}

export interface UseDataTableProps<TData extends RowData> extends Pick<
  TableOptions<DataTableFeatures, TData>,
  "columns" | "getRowId" | "defaultColumn"
> {
  /** The rows to show. Pass `undefined` until the first rows arrive, since `[]` means there are no results. */
  data: readonly TData[] | undefined;

  /**
   * The controlled query, as `{ config, query, onQueryChange, isPending? }`. `useDataTableUrlState` returns one for the URL.
   * Without it, the table keeps its own state and processes `data` in the browser.
   */
  queryState?: DataTableQueryStateProps;

  /**
   * Where sorting, filtering, and pagination run when `queryState` is set.
   * `server` expects `data` to hold the current page.
   * `client` processes every row of `data` in the browser.
   * Not allowed without `queryState`.
   *
   * @default "server"
   */
  mode?: "server" | "client";

  /**
   * The total number of rows on the server, used to count the pages.
   * Only allowed with `queryState` in `server` mode. Without it, the total stays unknown.
   */
  rowCount?: number;

  /**
   * The option counts of `select` columns and the `[min, max]` of `number` columns, by column id.
   * Wins over `count`, `min`, and `max` in the column's `meta`. An option without a count shows 0.
   *
   * ```ts
   * facets: {
   *   status: { todo: 12, done: 30 },
   *   estimatedHours: [0, 24],
   * }
   * ```
   */
  facets?: DataTableFacets;

  /**
   * Whether rows are being fetched. Dims the rows after 200ms once `data` is set.
   *
   * @default queryState.isPending, or false without it.
   */
  isFetching?: boolean;

  /** The error to show above the table. `undefined` and `null` mean there is none. */
  error?: unknown;

  /** Called when the Retry button is clicked. The button only renders with this and an `error`. */
  onRetry?: () => void;

  /**
   * The initial table state.
   * With `queryState`, the sorting, pagination, filters, global filter, and join operator come from the query instead.
   */
  initialState?: Partial<TableState<DataTableFeatures>>;

  /**
   * Whether the global filter is on. With `queryState`, set it on the config instead.
   *
   * @default false
   */
  enableGlobalFilter?: boolean;

  /**
   * The page sizes shown in the pagination. With `queryState`, set them on the config instead.
   *
   * @default [10, 20, 30, 40, 50]
   */
  pageSizeOptions?: readonly number[];
}

export interface DataTableProps<
  TData extends RowData,
> extends EmptyProps<"div"> {
  /** The table instance. */
  table: ReactTable<DataTableFeatures, TData, unknown>;

  /** The action bar to display above the table. */
  actionBar?: React.ReactNode;

  /**
   * Whether the header sticks to the top while the rows scroll inside the table.
   * Set the height with `className`, like `max-h-[600px]`.
   *
   * @default false
   */
  stickyHeader?: boolean;

  /**
   * Called when Escape is pressed inside the table while rows are selected, before the selection clears.
   * Call `event.preventDefault()` to keep the selection.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}

export interface DataTableToolbarProps<
  TData extends RowData,
> extends EmptyProps<"div"> {
  /** The table instance. */
  table: ReactTable<DataTableFeatures, TData, unknown>;

  /**
   * The placeholder of the global filter input.
   * The input only renders when this is set and global filtering is on.
   */
  globalFilterPlaceholder?: string;
}

export interface DataTableAdvancedToolbarProps<
  TData extends RowData,
> extends EmptyProps<"div"> {
  /** The table instance. */
  table: ReactTable<DataTableFeatures, TData, unknown>;

  /**
   * The placeholder of the global filter input.
   * The input only renders when this is set and global filtering is on.
   */
  globalFilterPlaceholder?: string;
}

export interface DataTableColumnHeaderProps<
  TData extends RowData,
  TValue,
> extends EmptyProps<typeof DropdownMenuTrigger> {
  /** The column instance. */
  column: Column<DataTableFeatures, TData, TValue>;

  /** The column label. Defaults to the column's `meta.label`, then its header text, then its id. */
  label?: string;
}

export interface DataTableDateFilterProps<TData extends RowData> {
  /** The column instance. */
  column: Column<DataTableFeatures, TData>;

  /** The title of the date picker. */
  title?: string;

  /** Whether to enable range selection. */
  multiple?: boolean;
}

export interface DataTableFacetedFilterProps<TData extends RowData, TValue> {
  /** The column instance. */
  column?: Column<DataTableFeatures, TData, TValue>;

  /** The title of the filter. */
  title?: string;

  /** The options of the filter. */
  options: ColumnSelectOption[];

  /** Whether to enable multiple selection. */
  multiple?: boolean;
}

export interface DataTableSliderFilterProps<TData extends RowData> {
  /** The column instance. */
  column: Column<DataTableFeatures, TData>;

  /** The title of the slider filter. */
  title?: string;
}

export interface DataTableRangeFilterProps<
  TData extends RowData,
> extends EmptyProps<"div"> {
  /** The column filter. */
  filter: ColumnFilterItem;

  /** The column instance. */
  column: Column<DataTableFeatures, TData>;

  /** The input id for screen readers. */
  inputId: string;

  /** The function to update the filter. */
  onFilterUpdate: (
    filterId: string,
    updates: Partial<Omit<ColumnFilterItem, "filterId">>,
  ) => void;
}

export interface DataTableFilterMenuProps<TData extends RowData> {
  /** The table instance. */
  table: ReactTable<DataTableFeatures, TData, unknown>;

  /** Whether the trigger is disabled. */
  disabled?: boolean;
}

export interface DataTableCommandFilterMenuProps<TData extends RowData> {
  /** The table instance. */
  table: ReactTable<DataTableFeatures, TData, unknown>;

  /** Whether the trigger is disabled. */
  disabled?: boolean;
}

export interface DataTableSortMenuProps<TData extends RowData> {
  /** The table instance. */
  table: ReactTable<DataTableFeatures, TData, unknown>;

  /** Whether the trigger is disabled. */
  disabled?: boolean;
}

export interface DataTablePaginationProps<
  TData extends RowData,
> extends EmptyProps<"div"> {
  /** The table instance. */
  table: ReactTable<DataTableFeatures, TData, unknown>;
}

export interface DataTableViewOptionsProps<TData extends RowData> {
  /** The table instance. */
  table: ReactTable<DataTableFeatures, TData, unknown>;

  /** Whether the trigger is disabled. */
  disabled?: boolean;
}

export interface DataTableSkeletonProps extends EmptyProps<"div"> {
  /** The number of columns in the table. */
  columnCount: number;

  /**
   * The number of rows in the table.
   *
   * @default 10
   */
  rowCount?: number;

  /**
   * The number of filters in the table.
   *
   * @default 0
   */
  filterCount?: number;

  /**
   * Array of CSS width values for each table column.
   * Values past `columnCount` are ignored.
   *
   * @default ["auto"]
   */
  cellWidths?: string[];

  /**
   * Whether to show the view options.
   *
   * @default true
   */
  withViewOptions?: boolean;

  /**
   * Whether to show the pagination bar.
   *
   * @default true
   */
  withPagination?: boolean;

  /**
   * Whether to prevent the table cells from shrinking.
   *
   * @default false
   */
  shrinkZero?: boolean;
}

export type GetDataTableActionsColumnProps<TData extends RowData> = Omit<
  Partial<ColumnDef<DataTableFeatures, TData>>,
  "id" | "header" | "cell"
> & {
  /**
   * Renders the row's menu items, such as `DropdownMenuItem`s.
   *
   * ```tsx
   * getDataTableActionsColumn({
   *   actions: ({ row }) => (
   *     <DropdownMenuItem onClick={() => onRowDelete(row.original)}>
   *       Delete
   *     </DropdownMenuItem>
   *   ),
   * })
   * ```
   */
  actions: (context: CellContext<DataTableFeatures, TData>) => React.ReactNode;

  /**
   * The accessible label of each row's menu trigger.
   * @default (row) => `Open actions for row ${row.getDisplayIndex() + 1}`
   */
  getAriaLabel?: (row: Row<DataTableFeatures, TData>) => string;

  /**
   * The width of the actions column in pixels.
   * @default 48
   */
  size?: number;

  /**
   * Whether the column can be hidden via the view options.
   * @default false
   */
  enableHiding?: boolean;

  /**
   * Whether the column can be sorted.
   * @default false
   */
  enableSorting?: boolean;
};
