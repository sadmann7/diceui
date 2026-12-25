"use client";

import type { ColumnDef } from "@tanstack/react-table";

import type { DataTableFeatures } from "@/lib/data-table-features";

import { createDataTableConfig } from "@/lib/data-table-config";
import { DataTable } from "@/registry/bases/ui-sdk/components/data-table/data-table";
import { DataTableColumnHeader } from "@/registry/bases/ui-sdk/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/registry/bases/ui-sdk/components/data-table/data-table-toolbar";
import { useDataTable } from "@/registry/bases/ui-sdk/hooks/use-data-table";
import { useDataTableUrlState } from "@/registry/bases/ui-sdk/hooks/use-data-table-url-state";
import { Badge } from "@/registry/bases/ui-sdk/ui/badge";

interface Project {
  id: string;
  title: string;
  status: "active" | "inactive";
  budget: number;
}

const data: Project[] = [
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
  columns: {
    title: { variant: "text" },
    status: { variant: "select" },
    budget: {},
  },
  defaultSorting: [{ id: "title", desc: false }],
  defaultPageSize: 5,
  pageSizeOptions: [5, 10, 20],
});

const columns: ColumnDef<DataTableFeatures, Project>[] = [
  {
    accessorKey: "title",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    meta: { label: "Title", placeholder: "Search titles..." },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => (
      <Badge variant="outline" className="capitalize">
        {row.original.status}
      </Badge>
    ),
    meta: {
      label: "Status",
      options: [
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  },
  {
    accessorKey: "budget",
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ row }) => `$${row.original.budget.toLocaleString("en-US")}`,
    meta: { label: "Budget" },
  },
];

const statusCounts: Record<string, number> = {};
for (const { status } of data) {
  statusCounts[status] = (statusCounts[status] ?? 0) + 1;
}

const facets = { status: statusCounts };

export default function DataTableUrlStateDemo() {
  const queryState = useDataTableUrlState(projectsTableConfig, {
    history: "push",
  });

  const { table } = useDataTable({
    queryState,
    mode: "client",
    data,
    columns,
    facets,
    getRowId: (row) => row.id,
  });

  return (
    <div className="data-table-container w-full min-w-0">
      <DataTable table={table}>
        <DataTableToolbar table={table} />
      </DataTable>
    </div>
  );
}
