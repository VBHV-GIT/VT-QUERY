"use client";

import { Fragment, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  className?: string;
}

const SQL_KEYWORDS = new Set([
  "SELECT",
  "FROM",
  "WHERE",
  "JOIN",
  "INNER",
  "LEFT",
  "RIGHT",
  "FULL",
  "OUTER",
  "CROSS",
  "ON",
  "GROUP",
  "BY",
  "ORDER",
  "HAVING",
  "LIMIT",
  "OFFSET",
  "AS",
  "AND",
  "OR",
  "NOT",
  "IN",
  "IS",
  "NULL",
  "COUNT",
  "SUM",
  "AVG",
  "MIN",
  "MAX",
  "DISTINCT",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "ASC",
  "DESC",
  "UNION",
  "ALL",
  "WITH",
  "INSERT",
  "INTO",
  "VALUES",
  "UPDATE",
  "SET",
  "DELETE",
  "CREATE",
  "TABLE",
  "DROP",
  "ALTER",
  "LIKE",
  "BETWEEN",
  "EXISTS",
  "CAST",
  "COALESCE",
  "STRFTIME",
]);

const TOKEN_REGEX =
  /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

function highlightSqlLine(line: string) {
  if (!line) return "\u00A0";

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${match.index}-${token}`;

    if (token.startsWith("--") || token.startsWith("/*")) {
      parts.push(
        <span key={key} className="text-muted-foreground italic">
          {token}
        </span>,
      );
    } else if (token.startsWith("'") || token.startsWith('"')) {
      parts.push(
        <span key={key} className="text-cyan-300">
          {token}
        </span>,
      );
    } else if (/^\d/.test(token)) {
      parts.push(
        <span key={key} className="text-zinc-200 tabular-nums">
          {token}
        </span>,
      );
    } else if (SQL_KEYWORDS.has(token.toUpperCase())) {
      parts.push(
        <span key={key} className="text-primary font-medium">
          {token}
        </span>,
      );
    } else {
      parts.push(
        <Fragment key={key}>{token}</Fragment>,
      );
    }

    lastIndex = TOKEN_REGEX.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts;
}

export function CodeBlock({
  code,
  language = "sql",
  filename = "query.sql",
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!code) return;
    const blob = new Blob([code], { type: "text/sql;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const lines = code.split("\n");

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card overflow-hidden",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs uppercase text-muted-foreground">
            {language}
          </span>
          <span className="text-xs text-muted-foreground/60">·</span>
          <span className="font-mono text-xs text-foreground">{filename}</span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            aria-label="Copy SQL"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 mr-1 text-primary" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 mr-1" />
                Copy
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDownload}
            aria-label={`Download ${filename}`}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Download className="h-3.5 w-3.5 mr-1" />
            Download
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto bg-background p-4">
        <pre className="font-mono text-xs leading-relaxed text-foreground">
          <code>
            {lines.map((line, idx) => (
              <div key={idx} className="flex">
                <span
                  aria-hidden="true"
                  className="w-8 shrink-0 pr-4 text-right font-mono tabular-nums text-muted-foreground/60 select-none"
                >
                  {idx + 1}
                </span>
                <span className="flex-1 whitespace-pre">
                  {language.toLowerCase() === "sql"
                    ? highlightSqlLine(line)
                    : line || "\u00A0"}
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
