"use client";

import { useCallback, useRef, useState } from "react";

export interface RichComponentPayload {
  id: string;
  type: string;
  lifecycle: "create" | "update" | "replace" | "remove";
  data: Record<string, unknown>;
  children?: string[];
  timestamp?: string;
  visible?: boolean;
  interactive?: boolean;
}

export interface ChatStreamChunk {
  rich: RichComponentPayload;
  simple?: {
    type?: string;
    text?: string;
    [key: string]: unknown;
  } | null;
  conversation_id: string;
  request_id: string;
  timestamp: number;
}

export interface StatusEntry {
  id: string;
  status: string;
  message: string;
  detail?: string;
  timestamp: string;
}

export interface TableDataState {
  columns: string[];
  rows: Record<string, unknown>[];
  title?: string;
  description?: string;
  rowCount: number;
}

export interface PlotlyChartSpec {
  data: Record<string, unknown>[];
  layout?: Record<string, unknown>;
  config?: Record<string, unknown>;
  title?: string;
}

export interface VTQueryMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sql?: string;
  tableData?: TableDataState | null;
  chartSpec?: PlotlyChartSpec | null;
  timestamp: string;
}

export interface UseVTQueryStreamReturn {
  conversationId: string | null;
  isStreaming: boolean;
  error: string | null;
  currentStatus: StatusEntry | null;
  statusHistory: StatusEntry[];
  sql: string;
  tableData: TableDataState | null;
  chartSpec: PlotlyChartSpec | null;
  summary: string;
  sendMessage: (message: string) => Promise<void>;
  stopStream: () => void;
  reset: () => void;
}

const DEFAULT_API_URL = "http://127.0.0.1:8000/api/vanna/v2/chat_sse";

function extractSqlFromMarkdown(text: string): string | null {
  const matches = [...text.matchAll(/```sql\s*([\s\S]*?)```/gi)];
  if (matches.length === 0) return null;
  return matches.map((m) => m[1].trim()).join("\n\n");
}

export function useVTQueryStream(apiUrl: string = DEFAULT_API_URL): UseVTQueryStreamReturn {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentStatus, setCurrentStatus] = useState<StatusEntry | null>(null);
  const [statusHistory, setStatusHistory] = useState<StatusEntry[]>([]);
  const [sql, setSql] = useState("");
  const [tableData, setTableData] = useState<TableDataState | null>(null);
  const [chartSpec, setChartSpec] = useState<PlotlyChartSpec | null>(null);
  const [summary, setSummary] = useState("");

  const abortControllerRef = useRef<AbortController | null>(null);
  const textBlocksRef = useRef<Map<string, string>>(new Map());
  const statusSeqRef = useRef(0);

  const stopStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const reset = useCallback(() => {
    stopStream();
    setError(null);
    setCurrentStatus(null);
    setStatusHistory([]);
    setSql("");
    setTableData(null);
    setChartSpec(null);
    setSummary("");
    textBlocksRef.current.clear();
  }, [stopStream]);

  const handleChunk = useCallback((chunk: ChatStreamChunk) => {
    if (chunk.conversation_id) {
      setConversationId(chunk.conversation_id);
    }

    const rich = chunk.rich;
    if (!rich) return;

    const data = rich.data || {};
    const timestamp = rich.timestamp || new Date().toISOString();

    switch (rich.type) {
      case "status_bar_update": {
        statusSeqRef.current += 1;
        const entry: StatusEntry = {
          id: `${rich.id || "status"}-${statusSeqRef.current}`,
          status: String(data.status || "working"),
          message: String(data.message || "Processing..."),
          detail: data.detail ? String(data.detail) : undefined,
          timestamp,
        };
        setCurrentStatus(entry);
        setStatusHistory((prev) => [...prev, entry]);
        break;
      }

      case "status_card": {
        const title = String(data.title || "Task");
        const status = String(data.status || "running");
        const description = data.description ? String(data.description) : undefined;
        const entry: StatusEntry = {
          id: rich.id || `card-${Date.now()}`,
          status,
          message: title,
          detail: description,
          timestamp,
        };
        setCurrentStatus(entry);
        setStatusHistory((prev) => {
          const idx = prev.findIndex((item) => item.id === entry.id);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = entry;
            return next;
          }
          return [...prev, entry];
        });

        const metadata = (data.metadata || {}) as Record<string, unknown>;
        const args = (metadata.args || {}) as Record<string, unknown>;
        const metaSql = args.sql || metadata.sql;
        if (typeof metaSql === "string" && metaSql.trim()) {
          setSql(metaSql.trim());
        }
        break;
      }

      case "notification": {
        statusSeqRef.current += 1;
        const level = String(data.level || "info");
        const msg = String(data.message || "");
        const entry: StatusEntry = {
          id: `${rich.id || "notif"}-${statusSeqRef.current}`,
          status: level === "error" ? "error" : "info",
          message: msg,
          timestamp,
        };
        setStatusHistory((prev) => [...prev, entry]);
        if (level === "error") {
          setError(msg);
        }
        break;
      }

      case "code_block": {
        const code = String(data.code || data.content || "");
        if (code.trim()) {
          setSql(code.trim());
        }
        break;
      }

      case "dataframe": {
        const rawRows = (Array.isArray(data.data)
          ? data.data
          : Array.isArray(data.rows)
            ? data.rows
            : []) as Record<string, unknown>[];
        const rawCols = Array.isArray(data.columns)
          ? (data.columns as string[])
          : rawRows.length > 0
            ? Object.keys(rawRows[0])
            : [];
        setTableData({
          columns: rawCols,
          rows: rawRows,
          title: data.title ? String(data.title) : "Query Results",
          description: data.description ? String(data.description) : undefined,
          rowCount: typeof data.row_count === "number" ? data.row_count : rawRows.length,
        });
        break;
      }

      case "chart": {
        const traces = Array.isArray(data.data) ? (data.data as Record<string, unknown>[]) : [];
        const layout = (data.layout && typeof data.layout === "object"
          ? data.layout
          : {}) as Record<string, unknown>;
        const config = (data.config && typeof data.config === "object"
          ? data.config
          : {}) as Record<string, unknown>;
        if (traces.length > 0) {
          setChartSpec({
            data: traces,
            layout,
            config,
            title: data.title ? String(data.title) : undefined,
          });
        }
        break;
      }

      case "text": {
        const content = String(data.content || "");
        const codeLang = data.code_language ? String(data.code_language).toLowerCase() : "";

        if (codeLang === "sql") {
          if (content.trim()) {
            setSql(content.trim());
          }
          break;
        }

        const extractedSql = extractSqlFromMarkdown(content);
        if (extractedSql) {
          setSql(extractedSql);
        }

        if (rich.id) {
          textBlocksRef.current.set(rich.id, content);
          setSummary(Array.from(textBlocksRef.current.values()).join("\n\n").trim());
        } else if (content.trim()) {
          setSummary((prev) => (prev ? `${prev}\n\n${content}` : content));
        }
        break;
      }

      default: {
        if (chunk.simple?.text) {
          const text = String(chunk.simple.text);
          setSummary((prev) => (prev ? `${prev}\n\n${text}` : text));
        }
        break;
      }
    }
  }, []);

  const sendMessage = useCallback(
    async (message: string) => {
      const trimmed = message.trim();
      if (!trimmed) return;

      stopStream();
      setError(null);
      setIsStreaming(true);
      setCurrentStatus({
        id: "init",
        status: "working",
        message: "Connecting to VT-Query agent...",
        timestamp: new Date().toISOString(),
      });
      setStatusHistory([]);
      setSql("");
      setTableData(null);
      setChartSpec(null);
      setSummary("");
      textBlocksRef.current.clear();

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          body: JSON.stringify({
            message: trimmed,
            conversation_id: conversationId ?? undefined,
            metadata: {},
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("Response body stream is unavailable.");
        }

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;

            const payload = line.slice(5).trim();
            if (!payload || payload === "[DONE]") {
              continue;
            }

            try {
              const parsed = JSON.parse(payload) as ChatStreamChunk | { type?: string; data?: { message?: string } };
              if ("type" in parsed && parsed.type === "error") {
                const errMsg = parsed.data?.message || "Unknown stream error";
                setError(errMsg);
                continue;
              }
              handleChunk(parsed as ChatStreamChunk);
            } catch (parseErr) {
              console.warn("Failed to parse SSE chunk:", payload, parseErr);
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const messageText = err instanceof Error ? err.message : "Failed to stream response";
        setError(messageText);
        setCurrentStatus({
          id: "error",
          status: "error",
          message: messageText,
          timestamp: new Date().toISOString(),
        });
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [apiUrl, conversationId, handleChunk, stopStream]
  );

  return {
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
  };
}
