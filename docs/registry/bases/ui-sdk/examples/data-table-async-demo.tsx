"use client";

import type { ColumnDef } from "@tanstack/react-table";

import * as React from "react";

import type { DataTableFeatures } from "@/lib/data-table-features";

import {
  createDataTableConfig,
  type InferDataTableQuery,
} from "@/lib/data-table-config";
import { DataTable } from "@/registry/bases/ui-sdk/components/data-table/data-table";
import { DataTableColumnHeader } from "@/registry/bases/ui-sdk/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/registry/bases/ui-sdk/components/data-table/data-table-toolbar";
import { useDataTable } from "@/registry/bases/ui-sdk/hooks/use-data-table";
import { Badge } from "@/registry/bases/ui-sdk/ui/badge";
import { Button } from "@/registry/bases/ui-sdk/ui/button";

interface Project {
  id: string;
  title: string;
  status: "active" | "inactive";
  budget: number;
}

interface ProjectsRequest {
  query: InferDataTableQuery<typeof projectsTableConfig>;
  shouldFail?: boolean;
}

interface ProjectsResponse {
  request?: ProjectsRequest;
  rows?: Project[];
  rowCount?: number;
  error?: unknown;
}

const projects: Project[] = [
  {
    id: "1",
    title: "Atlas migration",
    status: "active",
    budget: 82000,
  },
  {
    id: "2",
    title: "Billing portal",
    status: "active",
    budget: 64000,
  },
  {
    id: "3",
    title: "Checkout redesign",
    status: "inactive",
    budget: 41000,
  },
  {
    id: "4",
    title: "Customer survey",
    status: "active",
    budget: 12000,
  },
  {
    id: "5",
    title: "Data warehouse",
    status: "active",
    budget: 150000,
  },
  {
    id: "6",
    title: "Email templates",
    status: "inactive",
    budget: 9000,
  },
  {
    id: "7",
    title: "Fraud alerts",
    status: "active",
    budget: 73000,
  },
  {
    id: "8",
    title: "Help center",
    status: "inactive",
    budget: 18000,
  },
  {
    id: "9",
    title: "Invoice exports",
    status: "active",
    budget: 27000,
  },
  {
    id: "10",
    title: "Mobile app",
    status: "active",
    budget: 210000,
  },
  {
    id: "11",
    title: "Partner directory",
    status: "inactive",
    budget: 33000,
  },
  {
    id: "12",
    title: "Search upgrade",
    status: "active",
    budget: 56000,
  },
];

const projectsTableConfig = createDataTableConfig<Project>()({
  columns: { title: {}, status: {}, budget: {} },
  defaultPageSize: 5,
  pageSizeOptions: [5, 10, 20],
  enableGlobalFilter: true,
});

const columns: ColumnDef<DataTableFeatures, Project>[] = [
  {
    accessorKey: "title",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    meta: { label: "Title" },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => (
      <Badge variant="outline" className="capitalize">
        {row.original.status}
      </Badge>
    ),
    meta: { label: "Status" },
  },
  {
    accessorKey: "budget",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => `$${row.original.budget.toLocaleString("en-US")}`,
    meta: { label: "Budget" },
  },
];

async function fetchProjects({ query, shouldFail }: ProjectsRequest) {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  if (shouldFail) throw new Error("The projects couldn't be loaded.");

  const search = query.globalFilter.toLowerCase();
  const rows = projects.filter((project) =>
    project.title.toLowerCase().includes(search),
  );
  rows.sort((a, b) => {
    for (const { id, desc } of query.sorting) {
      if (a[id] !== b[id]) return a[id] < b[id] === desc ? 1 : -1;
    }
    return 0;
  });

  const start = (query.page - 1) * query.perPage;
  return {
    rows: rows.slice(start, start + query.perPage),
    rowCount: rows.length,
  };
}

export default function DataTableAsyncDemo() {
  const [request, setRequest] = React.useState<ProjectsRequest>({
    query: projectsTableConfig.defaultQuery,
  });
  const [response, setResponse] = React.useState<ProjectsResponse>({});

  React.useEffect(() => {
    let isCurrent = true;
    fetchProjects(request).then(
      (result) => {
        if (isCurrent) setResponse({ ...result, request });
      },
      (error: unknown) => {
        if (isCurrent) {
          setResponse((previous) => ({ ...previous, request, error }));
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [request]);

  const { query } = request;

  const { table } = useDataTable({
    queryState: {
      config: projectsTableConfig,
      query,
      onQueryChange: (query) => setRequest({ query }),
    },
    data: response.rows,
    rowCount: response.rowCount,
    isFetching: response.request !== request,
    error: response.error,
    onRetry: () => setRequest({ query }),
    columns,
    getRowId: (row) => row.id,
  });

  function onLoadingShow() {
    setResponse({});
    setRequest({ query });
  }

  return (
    <div className="data-table-container w-full min-w-0">
      <DataTable table={table}>
        <DataTableToolbar
          table={table}
          globalFilterPlaceholder="Search projects..."
        >
          <Button variant="outline" onClick={onLoadingShow}>
            Show loading
          </Button>
          <Button
            variant="outline"
            onClick={() => setRequest({ query, shouldFail: true })}
          >
            Show error
          </Button>
        </DataTableToolbar>
      </DataTable>
    </div>
  );
}
