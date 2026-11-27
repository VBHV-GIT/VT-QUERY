"use client";

import { useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  BarChart3,
  Check,
  Code2,
  Copy,
  Database,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Table2,
  Terminal,
  AlertCircle,
} from "lucide-react";

import { useVTQueryStream } from "@/hooks/useVTQueryStream";
import { PlotlyChart } from "@/components/PlotlyChart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SAMPLE_PROMPTS = [
  "Show total revenue by product category as a bar chart",
  "What are the monthly order trends in 2026?",
  "List the top 5 customers by total spending",
  "Show all completed orders with customer name and product",
];

function getStatusBadgeVariant(status?: string): "default" | "secondary" | "destructive" | "outline" {
  if (!status) return "secondary";
  const s = status.toLowerCase();
  if (s === "error" || s === "failed") return "destructive";
  if (s === "success" || s === "completed") return "default";
  return "secondary";
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [copiedSql, setCopiedSql] = useState(false);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isStreaming) return;
    await sendMessage(prompt);
  };

  const handleSampleClick = async (sample: string) => {
    setPrompt(sample);
    await sendMessage(sample);
  };

  const handleCopySql = async () => {
    if (!sql) return;
    await navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 1800);
  };

  const hasResults = Boolean(currentStatus || statusHistory.length || sql || tableData || chartSpec || summary || error);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-100">
                VT-Query
              </h1>
              <p className="text-xs text-slate-400">
                Connected to <span className="font-mono text-slate-300">sample.db</span> (customers, products, orders)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {conversationId && (
              <Badge variant="outline" className="font-mono text-xs border-slate-700 text-slate-300 hidden sm:inline-flex">
                conv: {conversationId.slice(0, 8)}
              </Badge>
            )}
            <Badge
              variant={isStreaming ? "default" : "secondary"}
              className="gap-1.5"
            >
              {isStreaming ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Streaming
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Ready
                </>
              )}
            </Badge>
            {hasResults && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={reset}
                className="text-slate-400 hover:text-slate-100"
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Prompt Input & Sample Queries */}
        <Card className="bg-slate-900/70 border-slate-800 shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              Ask a question about your data
            </CardTitle>
            <CardDescription className="text-slate-400">
              Streams live status, SQL generation, query results, Plotly charts, and summaries via SSE.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., Show total revenue by product category as a bar chart..."
                className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50"
              />
              {isStreaming ? (
                <Button type="button" variant="destructive" onClick={stopStream} className="shrink-0">
                  <Square className="h-4 w-4 mr-1.5" />
                  Stop
                </Button>
              ) : (
                <Button type="submit" disabled={!prompt.trim()} className="shrink-0 bg-cyan-600 hover:bg-cyan-500 text-white">
                  <Send className="h-4 w-4 mr-1.5" />
                  Run Query
                </Button>
              )}
            </form>

            <div className="flex flex-wrap gap-2">
              {SAMPLE_PROMPTS.map((sample) => (
                <Button
                  key={sample}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isStreaming}
                  onClick={() => handleSampleClick(sample)}
                  className="text-xs border-slate-800 bg-slate-950/60 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  {sample}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Error Alert */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
            >
              <Card className="bg-red-950/40 border-red-900/70">
                <CardContent className="py-3.5 flex items-center gap-3 text-red-200 text-sm">
                  <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                  <span>{error}</span>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Status Container */}
        <Card className="bg-slate-900/70 border-slate-800">
          <CardHeader className="py-3.5 flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-400" />
              <CardTitle className="text-sm font-medium text-slate-200">Status</CardTitle>
            </div>
            {currentStatus && (
              <Badge variant={getStatusBadgeVariant(currentStatus.status)}>
                {currentStatus.status}
              </Badge>
            )}
          </CardHeader>
          <CardContent className="pt-0">
            {statusHistory.length === 0 ? (
              <p className="text-xs text-slate-500">
                Waiting for a query. Pick a sample prompt above or type your own question.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {statusHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 text-xs rounded-md bg-slate-950/60 border border-slate-800/70 px-3 py-2"
                  >
                    <div className="space-y-0.5">
                      <span className="text-slate-200 font-medium">{item.message}</span>
                      {item.detail && (
                        <p className="text-slate-400">{item.detail}</p>
                      )}
                    </div>
                    <Badge variant={getStatusBadgeVariant(item.status)} className="text-[10px] shrink-0">
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results Workspace */}
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList className="bg-slate-900 border border-slate-800">
            <TabsTrigger value="all">Overview</TabsTrigger>
            <TabsTrigger value="chart" className="gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" />
              Chart
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-1.5">
              <Table2 className="h-3.5 w-3.5" />
              Data Table
            </TabsTrigger>
            <TabsTrigger value="sql" className="gap-1.5">
              <Code2 className="h-3.5 w-3.5" />
              SQL Code
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab: Summary, Chart, Data Table, SQL Code */}
          <TabsContent value="all" className="space-y-6">
            {/* Summary Container */}
            <Card className="bg-slate-900/70 border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-cyan-400" />
                  Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                {summary ? (
                  <div className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {summary}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    The natural-language summary from the agent will appear here.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Chart & SQL Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart Container */}
              <Card className="bg-slate-900/70 border-slate-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-cyan-400" />
                    {chartSpec?.title || "Chart"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {chartSpec ? (
                    <PlotlyChart spec={chartSpec} />
                  ) : (
                    <div className="h-[240px] flex items-center justify-center rounded-lg border border-dashed border-slate-800 text-xs text-slate-500">
                      Plotly visualization will render here when generated.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* SQL Code Container */}
              <Card className="bg-slate-900/70 border-slate-800">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-cyan-400" />
                    SQL Code
                  </CardTitle>
                  {sql && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleCopySql}
                      className="h-7 text-xs text-slate-400 hover:text-slate-100"
                    >
                      {copiedSql ? (
                        <>
                          <Check className="h-3.5 w-3.5 mr-1 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 mr-1" />
                          Copy
                        </>
                      )}
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  {sql ? (
                    <pre className="rounded-lg bg-slate-950 border border-slate-800 p-4 text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
                      <code>{sql}</code>
                    </pre>
                  ) : (
                    <div className="h-[240px] flex items-center justify-center rounded-lg border border-dashed border-slate-800 text-xs text-slate-500">
                      Generated SQL query will appear here.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Data Table Container */}
            <Card className="bg-slate-900/70 border-slate-800">
              <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
                    <Table2 className="h-4 w-4 text-cyan-400" />
                    {tableData?.title || "Data Table"}
                  </CardTitle>
                  {tableData?.description && (
                    <CardDescription className="text-xs text-slate-400 mt-1">
                      {tableData.description}
                    </CardDescription>
                  )}
                </div>
                {tableData && (
                  <Badge variant="outline" className="border-slate-700 text-slate-300">
                    {tableData.rowCount} rows
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                {tableData && tableData.rows.length > 0 ? (
                  <div className="rounded-lg border border-slate-800 overflow-x-auto max-h-[420px]">
                    <Table>
                      <TableHeader className="bg-slate-950/90 sticky top-0">
                        <TableRow className="border-slate-800 hover:bg-transparent">
                          {tableData.columns.map((col) => (
                            <TableHead key={col} className="text-slate-300 font-mono text-xs whitespace-nowrap">
                              {col}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tableData.rows.map((row, idx) => (
                          <TableRow key={idx} className="border-slate-800/70 hover:bg-slate-800/40">
                            {tableData.columns.map((col) => (
                              <TableCell key={col} className="text-xs text-slate-200 whitespace-nowrap">
                                {row[col] === null || row[col] === undefined ? "—" : String(row[col])}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="h-32 flex items-center justify-center rounded-lg border border-dashed border-slate-800 text-xs text-slate-500">
                    Query result rows will appear here.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Focused Chart Tab */}
          <TabsContent value="chart">
            <Card className="bg-slate-900/70 border-slate-800">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-slate-200">
                  {chartSpec?.title || "Plotly Visualization"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {chartSpec ? (
                  <PlotlyChart spec={chartSpec} />
                ) : (
                  <p className="text-xs text-slate-500 py-8 text-center">No chart generated yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Focused Table Tab */}
          <TabsContent value="table">
            <Card className="bg-slate-900/70 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-200">
                  {tableData?.title || "Data Table"}
                </CardTitle>
                {tableData && (
                  <Badge variant="outline" className="border-slate-700 text-slate-300">
                    {tableData.rowCount} rows
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                {tableData && tableData.rows.length > 0 ? (
                  <div className="rounded-lg border border-slate-800 overflow-x-auto max-h-[520px]">
                    <Table>
                      <TableHeader className="bg-slate-950/90 sticky top-0">
                        <TableRow className="border-slate-800 hover:bg-transparent">
                          {tableData.columns.map((col) => (
                            <TableHead key={col} className="text-slate-300 font-mono text-xs whitespace-nowrap">
                              {col}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tableData.rows.map((row, idx) => (
                          <TableRow key={idx} className="border-slate-800/70 hover:bg-slate-800/40">
                            {tableData.columns.map((col) => (
                              <TableCell key={col} className="text-xs text-slate-200 whitespace-nowrap">
                                {row[col] === null || row[col] === undefined ? "—" : String(row[col])}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 py-8 text-center">No table data yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Focused SQL Tab */}
          <TabsContent value="sql">
            <Card className="bg-slate-900/70 border-slate-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-200">Generated SQL</CardTitle>
                {sql && (
                  <Button type="button" variant="ghost" size="sm" onClick={handleCopySql}>
                    {copiedSql ? "Copied" : "Copy"}
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {sql ? (
                  <pre className="rounded-lg bg-slate-950 border border-slate-800 p-4 text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
                    <code>{sql}</code>
                  </pre>
                ) : (
                  <p className="text-xs text-slate-500 py-8 text-center">No SQL generated yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
