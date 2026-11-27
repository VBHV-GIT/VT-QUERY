"use client";

import { useEffect, useMemo } from "react";
import {
  type ColumnDef,
  type Row,
  columnVisibilityFeature,
  createPaginatedRowModel,
  createSortedRowModel,
  flexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Frame, FrameFooter } from "@/components/ui/frame";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface QueryResultTableProps {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount?: number;
}

type RowRecord = Record<string, unknown>;

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});

function isNumericValue(val: unknown): boolean {
  if (typeof val === "number") return Number.isFinite(val);
  if (typeof val === "string" && val.trim() !== "") {
    return Number.isFinite(Number(val));
  }
  return false;
}

function isDateValue(val: unknown): boolean {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return false;
  return !Number.isNaN(Date.parse(trimmed));
}

function detectColumnKind(
  col: string,
  rows: RowRecord[],
): "number" | "date" | "text" {
  const nonNull = rows
    .map((r) => r[col])
    .filter((v) => v !== null && v !== undefined && v !== "");
  if (nonNull.length === 0) return "text";
  if (nonNull.every(isNumericValue)) return "number";
  if (nonNull.every(isDateValue)) return "date";
  return "text";
}

function compareValues(
  a: unknown,
  b: unknown,
  kind: "number" | "date" | "text",
): number {
  const aEmpty = a === null || a === undefined || a === "";
  const bEmpty = b === null || b === undefined || b === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  if (kind === "number") {
    return Number(a) - Number(b);
  }
  if (kind === "date") {
    return Date.parse(String(a)) - Date.parse(String(b));
  }
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export function QueryResultTable({
  columns: columnNames,
  rows,
  rowCount,
}: QueryResultTableProps) {
  const pageSize = 10;
  const totalCount = rowCount ?? rows.length;

  const columnDefs = useMemo<ColumnDef<typeof features, RowRecord>[]>(() => {
    return columnNames.map((col) => {
      const kind = detectColumnKind(col, rows);
      return {
        id: col,
        accessorFn: (row) => row[col],
        header: () => (
          <span
            className={cn(
              "font-mono text-xs text-muted-foreground",
              kind === "number" && "ml-auto",
            )}
          >
            {col}
          </span>
        ),
        sortingFn: (
          rowA: Row<typeof features, RowRecord>,
          rowB: Row<typeof features, RowRecord>,
        ) => compareValues(rowA.original[col], rowB.original[col], kind),
        cell: ({ getValue }) => {
          const val = getValue();
          const formatted =
            val === null || val === undefined ? "—" : String(val);
          return (
            <div
              className={cn(
                "text-xs whitespace-nowrap",
                kind === "number"
                  ? "text-right font-mono tabular-nums text-foreground"
                  : "text-foreground",
              )}
            >
              {formatted}
            </div>
          );
        },
      };
    });
  }, [columnNames, rows]);

  const table = useTable(
    {
      columns: columnDefs,
      data: rows,
      enableSortingRemoval: false,
      features,
      initialState: {
        pagination: {
          pageIndex: 0,
          pageSize,
        },
      },
    },
    (state) => ({
      pagination: state.pagination,
      sorting: state.sorting,
    }),
  );

  // Reset to page 1 when a new query result arrives.
  useEffect(() => {
    table.setPageIndex(0);
  }, [rows, columnNames, table]);

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-xs text-muted-foreground">
        No rows returned
      </div>
    );
  }

  const pageCount = Math.max(1, table.getPageCount());
  const currentPageIndex = table.state.pagination.pageIndex;

  return (
    <Frame className="w-full rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          Query results
        </span>
        <Badge
          variant="outline"
          className="font-mono text-[11px] tabular-nums border-border text-foreground"
        >
          {totalCount} {totalCount === 1 ? "row" : "rows"}
        </Badge>
      </div>

      <div className="overflow-x-auto max-h-[440px]">
        <Table className="w-full">
          <TableHeader className="sticky top-0 z-10 bg-card border-b border-border">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                className="border-border hover:bg-transparent"
                key={headerGroup.id}
              >
                {headerGroup.headers.map((header) => {
                  const sort = header.column.getIsSorted();
                  return (
                    <TableHead
                      aria-sort={
                        sort === "asc"
                          ? "ascending"
                          : sort === "desc"
                            ? "descending"
                            : undefined
                      }
                      key={header.id}
                      className="whitespace-nowrap"
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <div
                          className="flex h-full cursor-pointer select-none items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                          onClick={header.column.getToggleSortingHandler()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              header.column.getToggleSortingHandler()?.(e);
                            }
                          }}
                          role="button"
                          tabIndex={0}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          {{
                            asc: (
                              <ChevronUpIcon
                                aria-hidden="true"
                                className="size-3.5 shrink-0 text-primary"
                              />
                            ),
                            desc: (
                              <ChevronDownIcon
                                aria-hidden="true"
                                className="size-3.5 shrink-0 text-primary"
                              />
                            ),
                          }[sort as string] ?? null}
                        </div>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} className="border-border">
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <FrameFooter className="border-t border-border p-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <p className="text-muted-foreground text-xs">Viewing</p>
            <Select
              items={Array.from({ length: pageCount }, (_, i) => {
                const start = i * pageSize + 1;
                const end = Math.min((i + 1) * pageSize, table.getRowCount());
                const pageNum = i + 1;
                return { label: `${start}-${end}`, value: pageNum };
              })}
              onValueChange={(value) => {
                table.setPageIndex((value as number) - 1);
              }}
              value={currentPageIndex + 1}
            >
              <SelectTrigger
                aria-label="Select result range"
                className="w-fit min-w-none font-mono text-xs"
                size="sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {Array.from({ length: pageCount }, (_, i) => {
                  const start = i * pageSize + 1;
                  const end = Math.min((i + 1) * pageSize, table.getRowCount());
                  const pageNum = i + 1;
                  return (
                    <SelectItem key={pageNum} value={pageNum} className="font-mono text-xs">
                      {`${start}-${end}`}
                    </SelectItem>
                  );
                })}
              </SelectPopup>
            </Select>
            <p className="text-muted-foreground text-xs">
              of{" "}
              <strong className="font-mono font-medium tabular-nums text-foreground">
                {table.getRowCount()}
              </strong>{" "}
              results
            </p>
          </div>

          <Pagination className="justify-end w-auto mx-0">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  className="sm:*:[svg]:hidden"
                  render={
                    <Button
                      disabled={!table.getCanPreviousPage()}
                      onClick={() => table.previousPage()}
                      size="sm"
                      variant="outline"
                    />
                  }
                />
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  className="sm:*:[svg]:hidden"
                  render={
                    <Button
                      disabled={!table.getCanNextPage()}
                      onClick={() => table.nextPage()}
                      size="sm"
                      variant="outline"
                    />
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </FrameFooter>
    </Frame>
  );
}
