"use client";

import { useMemo, useState } from "react";
import { MotionConfig, motion, AnimatePresence } from "framer-motion";
import {
  ArrowUp,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Crown,
  Database,
  Package,
  Plus,
  ShoppingCart,
  Square,
  TrendingUp,
  Users,
} from "lucide-react";

import { useVTQueryStream } from "@/hooks/useVTQueryStream";
import { PlotlyChart } from "@/components/PlotlyChart";
import { QueryResultTable } from "@/components/p-table-4";
import {
  AgentActivity,
  type AgentActivityStep,
} from "@/components/agents/agent-activity";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import {
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea,
} from "@/components/ui/prompt-input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const STARTER_CARDS = [
  {
    title: "Revenue by Category",
    query: "Show total revenue by product category as a bar chart",
    icon: BarChart3,
  },
  {
    title: "Monthly Order Trends",
    query: "What are the monthly order trends in 2026?",
    icon: TrendingUp,
  },
  {
    title: "Top Spending Customers",
    query: "List the top 5 customers by total spending",
    icon: Crown,
  },
  {
    title: "Completed Orders",
    query: "Show all completed orders with customer name and product",
    icon: CheckCircle2,
  },
] as const;

const DB_SCHEMA = [
  {
    name: "customers",
    rowCount: "12 rows",
    icon: Users,
    columns: ["id", "name", "email", "city", "segment"],
  },
  {
    name: "products",
    rowCount: "12 rows",
    icon: Package,
    columns: ["id", "name", "category", "price"],
  },
  {
    name: "orders",
    rowCount: "40 rows",
    icon: ShoppingCart,
    columns: [
      "id",
      "customer_id",
      "product_id",
      "quantity",
      "total_amount",
      "status",
      "order_date",
    ],
  },
] as const;

function formatSummary(text: string): string {
  return text
    .replace(/^\s*\*{0,2}Summary:\*{0,2}\s*/i, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .trim();
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<string[]>([]);
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({
    customers: false,
    products: false,
    orders: false,
  });
  const [activeTab, setActiveTab] = useState<"chart" | "table" | "sql">("table");

  const {
    conversationId,
    isStreaming,
    error,
    currentStatus,
    statusHistory,
    sql,
    tableData,
    chartSpec,
    summary,
    sendMessage,
    stopStream,
    reset,
  } = useVTQueryStream();

  const submitQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || isStreaming) return;

    setActiveQuestion(trimmed);
    setSessionQuestions((prev) =>
      prev[0] === trimmed
        ? prev
        : [trimmed, ...prev.filter((q) => q !== trimmed)],
    );
    setPrompt("");
    await sendMessage(trimmed);
  };

  const handlePromptSubmit = async () => {
    await submitQuery(prompt);
  };

  const handleRetry = async () => {
    if (!activeQuestion || isStreaming) return;
    await sendMessage(activeQuestion);
  };

  const handleClear = () => {
    reset();
    setActiveQuestion(null);
  };

  const toggleTable = (tableName: string) => {
    setExpandedTables((prev) => ({
      ...prev,
      [tableName]: !prev[tableName],
    }));
  };

  const hasStarted = Boolean(activeQuestion);

  const activityItems = useMemo<AgentActivityStep[]>(() => {
    const steps: AgentActivityStep[] = statusHistory.map((item, idx) => {
      const isLast = idx === statusHistory.length - 1;
      return {
        id: item.id,
        type: "step",
        label: item.detail ? `${item.message} — ${item.detail}` : item.message,
        status: isStreaming && isLast ? "active" : "complete",
        meta: item.status,
      };
    });

    if (error) {
      steps.push({
        id: "error-step",
        type: "step",
        label: error,
        status: "complete",
        meta: "error",
      });
    }

    return steps;
  }, [statusHistory, isStreaming, error]);

  return (
    <MotionConfig reducedMotion="user">
      <SidebarProvider>
        <div className="flex min-h-dvh w-full bg-zinc-950 text-zinc-100">
          {/* Left Sidebar */}
          <Sidebar collapsible="offcanvas" className="border-r border-zinc-800/80">
            <SidebarHeader className="px-4 py-3.5 border-b border-zinc-800/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                    <Database className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-semibold tracking-tight text-zinc-100">
                    VT-Query
                  </span>
                </div>

                <div className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      error
                        ? "bg-red-400"
                        : isStreaming
                          ? "bg-cyan-400 animate-pulse"
                          : "bg-emerald-400",
                    )}
                  />
                  <span>
                    {error ? "Error" : isStreaming ? "Streaming" : "Connected"}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClear}
                className="w-full justify-start gap-2 rounded-lg border-zinc-800 bg-zinc-900/70 text-xs font-medium text-zinc-200 hover:bg-zinc-800 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5 text-cyan-400" />
                New Query
              </Button>

              {conversationId && (
                <p className="text-[11px] font-mono text-zinc-500 truncate">
                  session: {conversationId.slice(0, 8)}
                </p>
              )}
            </SidebarHeader>

            <SidebarContent className="p-2">
              {/* Interactive Database Schema */}
              <SidebarGroup>
                <SidebarGroupLabel className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  sample.db schema
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu className="space-y-1">
                    {DB_SCHEMA.map((table) => {
                      const TableIcon = table.icon;
                      const isExpanded = Boolean(expandedTables[table.name]);
                      return (
                        <SidebarMenuItem key={table.name}>
                          <SidebarMenuButton
                            type="button"
                            onClick={() => toggleTable(table.name)}
                            aria-expanded={isExpanded}
                            className="w-full justify-between rounded-lg px-2.5 py-2 text-xs text-zinc-200 hover:bg-zinc-900"
                          >
                            <span className="flex items-center gap-2 font-mono">
                              <TableIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                              <span>{table.name}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] text-zinc-500">
                                {table.rowCount}
                              </span>
                              <ChevronRight
                                className={cn(
                                  "h-3.5 w-3.5 text-zinc-500 transition-transform",
                                  isExpanded && "rotate-90",
                                )}
                              />
                            </span>
                          </SidebarMenuButton>

                          {isExpanded && (
                            <div className="mt-1 ml-3 border-l border-zinc-800 pl-3 pr-1 pb-2 space-y-2">
                              <div className="flex flex-wrap gap-1 pt-1">
                                {table.columns.map((col) => (
                                  <span
                                    key={col}
                                    className="rounded border border-zinc-800 bg-zinc-900/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400"
                                  >
                                    {col}
                                  </span>
                                ))}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isStreaming}
                                onClick={() =>
                                  submitQuery(
                                    `Show first 10 rows from ${table.name}`,
                                  )
                                }
                                className="h-6 px-2 text-[11px] font-medium text-cyan-400 hover:bg-cyan-500/10 hover:text-cyan-300"
                              >
                                Preview table
                              </Button>
                            </div>
                          )}
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>

              <SidebarSeparator className="bg-zinc-800/80" />

              {/* Session Questions */}
              <SidebarGroup>
                <SidebarGroupLabel className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  Session questions
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  {sessionQuestions.length === 0 ? (
                    <p className="px-2.5 py-1.5 text-xs text-zinc-500">
                      No questions asked yet.
                    </p>
                  ) : (
                    <SidebarMenu>
                      {sessionQuestions.map((q) => (
                        <SidebarMenuItem key={q}>
                          <SidebarMenuButton
                            type="button"
                            isActive={q === activeQuestion}
                            disabled={isStreaming}
                            onClick={() => submitQuery(q)}
                            className="text-xs text-left h-auto py-2 rounded-lg"
                          >
                            <span className="line-clamp-2">{q}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  )}
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="p-3 border-t border-zinc-800/80">
              <p className="text-[11px] font-mono text-zinc-500">
                127.0.0.1:8000 · SQLite
              </p>
            </SidebarFooter>
          </Sidebar>

          {/* Centre Column */}
          <SidebarInset className="flex flex-col h-dvh bg-zinc-950">
            {/* Slim Top Workspace Header */}
            <header className="h-12 shrink-0 flex items-center justify-between gap-3 border-b border-zinc-800/80 px-4">
              <div className="flex items-center gap-3">
                <SidebarTrigger
                  aria-label="Toggle sidebar"
                  className="focus-visible:ring-2 focus-visible:ring-ring"
                />
                <span className="text-xs font-medium text-zinc-400">
                  Active DB:{" "}
                  <span className="font-mono text-zinc-200">sample.db</span>
                </span>
              </div>

              <Badge
                variant="outline"
                className="rounded-full border-zinc-800 bg-zinc-900/80 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300"
              >
                qwen2.5-coder:3b
              </Badge>
            </header>

            {/* Main Scrollable Area with Top Radial Spotlight */}
            <main className="flex-1 overflow-y-auto px-4 py-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-500/10 via-zinc-950 to-zinc-950">
              {!hasStarted ? (
                <div className="mx-auto flex h-full max-w-3xl flex-col justify-center gap-8 py-8">
                  <div className="space-y-4 text-center sm:text-left">
                    <div className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-xs font-mono text-zinc-300">
                      SQLite • sample.db • Local Ollama
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-100">
                      Ask <span className="text-cyan-400">sample.db</span>{" "}
                      anything
                    </h1>
                    <p className="text-sm sm:text-base text-zinc-400 max-w-xl">
                      Query customers, products, and orders in plain English
                      with live SQL generation, interactive tables, and charts.
                    </p>
                  </div>

                  {/* 2x2 Starter Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {STARTER_CARDS.map((card) => {
                      const CardIcon = card.icon;
                      return (
                        <button
                          key={card.title}
                          type="button"
                          disabled={isStreaming}
                          onClick={() => submitQuery(card.query)}
                          className="group cursor-pointer flex items-start gap-3.5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-left transition-colors hover:border-cyan-500/50 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                        >
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-cyan-400 group-hover:border-cyan-500/40">
                            <CardIcon className="h-4 w-4" />
                          </div>
                          <div className="space-y-1">
                            <div className="text-sm font-semibold text-zinc-100">
                              {card.title}
                            </div>
                            <p className="text-xs text-zinc-400 leading-relaxed">
                              {card.query}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-4xl space-y-5">
                  {/* Current Question */}
                  <section aria-label="Current question" className="space-y-1">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                      Question
                    </p>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
                      {activeQuestion}
                    </h1>
                  </section>

                  {/* Query Status via AgentActivity */}
                  {(activityItems.length > 0 || isStreaming) && (
                    <section
                      aria-label="Query status"
                      className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
                    >
                      <AgentActivity
                        items={activityItems}
                        status={isStreaming ? "working" : "complete"}
                        collapseOnComplete={true}
                        activeLabel={currentStatus?.message || "Running query..."}
                        summary={
                          error
                            ? `Failed: ${error}`
                            : `${activityItems.length} ${activityItems.length === 1 ? "step" : "steps"} completed`
                        }
                      />
                    </section>
                  )}

                  {/* Error Banner with Retry */}
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        role="alert"
                        className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-red-400">
                            Query failed
                          </p>
                          <p className="text-xs text-zinc-200">{error}</p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleRetry}
                          disabled={isStreaming}
                          className="shrink-0 border-red-500/40 hover:bg-red-500/20"
                        >
                          Retry
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Summary */}
                  {(summary || isStreaming) && (
                    <section
                      aria-label="Summary"
                      className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2"
                    >
                      <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                        Summary
                      </h2>
                      {summary ? (
                        <p className="text-sm leading-relaxed text-zinc-100 whitespace-pre-wrap">
                          {formatSummary(summary)}
                        </p>
                      ) : (
                        <div className="space-y-2 pt-1">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-5/6" />
                        </div>
                      )}
                    </section>
                  )}

                  {/* Results Tabs: Chart, Table, SQL */}
                  {(isStreaming || chartSpec || tableData || sql) && (
                    <section
                      aria-label="Results"
                      className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-5 space-y-4"
                    >
                      <Tabs
                        value={activeTab}
                        onValueChange={(val) =>
                          setActiveTab(val as "chart" | "table" | "sql")
                        }
                      >
                        <TabsList className="bg-zinc-950 border border-zinc-800">
                          <TabsTrigger value="chart">Chart</TabsTrigger>
                          <TabsTrigger value="table">
                            Table
                            {tableData ? (
                              <span className="ml-1.5 font-mono text-[11px] text-zinc-400">
                                {tableData.rowCount}
                              </span>
                            ) : null}
                          </TabsTrigger>
                          <TabsTrigger value="sql">SQL</TabsTrigger>
                        </TabsList>

                        <TabsContent value="chart" className="mt-4">
                          {chartSpec ? (
                            <PlotlyChart spec={chartSpec} />
                          ) : isStreaming ? (
                            <Skeleton className="h-[360px] w-full" />
                          ) : (
                            <p className="py-10 text-center text-xs text-zinc-500">
                              No chart was generated for this query.
                            </p>
                          )}
                        </TabsContent>

                        <TabsContent value="table" className="mt-4">
                          {tableData ? (
                            <QueryResultTable
                              columns={tableData.columns}
                              rows={tableData.rows}
                              rowCount={tableData.rowCount}
                            />
                          ) : isStreaming ? (
                            <div className="space-y-2">
                              <Skeleton className="h-8 w-full" />
                              <Skeleton className="h-8 w-full" />
                              <Skeleton className="h-8 w-full" />
                            </div>
                          ) : (
                            <div className="py-10 text-center text-xs text-zinc-500">
                              No rows returned
                            </div>
                          )}
                        </TabsContent>

                        <TabsContent value="sql" className="mt-4">
                          {sql ? (
                            <CodeBlock
                              code={sql}
                              language="sql"
                              filename="query.sql"
                            />
                          ) : isStreaming ? (
                            <div className="space-y-2">
                              <Skeleton className="h-4 w-3/4" />
                              <Skeleton className="h-4 w-1/2" />
                            </div>
                          ) : (
                            <div className="py-10 text-center text-xs text-zinc-500">
                              No SQL query was generated.
                            </div>
                          )}
                        </TabsContent>
                      </Tabs>
                    </section>
                  )}
                </div>
              )}
            </main>

            {/* Fixed Bottom Unified Prompt Composer */}
            <footer className="shrink-0 bg-zinc-950 px-4 pb-4 pt-2">
              <div className="mx-auto max-w-4xl">
                <PromptInput
                  value={prompt}
                  onValueChange={setPrompt}
                  isLoading={isStreaming}
                  onSubmit={handlePromptSubmit}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3 shadow-xl transition-colors focus-within:border-cyan-500/60"
                >
                  <PromptInputTextarea
                    placeholder="Ask a question about customers, products, or orders..."
                    aria-label="Ask a question about sample.db"
                    className="min-h-[44px] bg-transparent border-0 shadow-none text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:ring-0"
                  />
                  <PromptInputActions className="flex items-center justify-between pt-2">
                    <span className="text-[11px] text-zinc-500 select-none">
                      Enter to run • Shift+Enter for new line
                    </span>

                    <div className="flex items-center gap-2">
                      {isStreaming && (
                        <PromptInputAction tooltip="Stop query">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={stopStream}
                            aria-label="Stop query"
                            className="h-8 rounded-xl px-3 text-xs"
                          >
                            <Square className="h-3.5 w-3.5 mr-1.5" />
                            Stop
                          </Button>
                        </PromptInputAction>
                      )}
                      <PromptInputAction tooltip="Run query (Enter)">
                        <Button
                          type="button"
                          size="icon"
                          disabled={!prompt.trim() || isStreaming}
                          onClick={handlePromptSubmit}
                          aria-label="Run query"
                          className="h-8 w-8 rounded-xl bg-cyan-500 text-zinc-950 hover:bg-cyan-400 disabled:opacity-40"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                      </PromptInputAction>
                    </div>
                  </PromptInputActions>
                </PromptInput>
              </div>
            </footer>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </MotionConfig>
  );
}
