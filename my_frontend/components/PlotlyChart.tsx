"use client";

import { useEffect, useRef } from "react";
import type { PlotlyChartSpec } from "@/hooks/useVTQueryStream";

interface PlotlyChartProps {
  spec: PlotlyChartSpec;
}

const CYAN_PALETTE = ["#06b6d4", "#22d3ee", "#0891b2", "#67e8f9", "#155e75"];

export function PlotlyChart({ spec }: PlotlyChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    let plotlyInstance: typeof import("plotly.js-dist-min") | null = null;
    const node = containerRef.current;
    let resizeObserver: ResizeObserver | null = null;

    async function renderPlot() {
      if (!node) return;
      const Plotly = await import("plotly.js-dist-min");
      if (!active || !node) return;
      plotlyInstance = Plotly;

      const computedFont =
        getComputedStyle(document.documentElement)
          .getPropertyValue("--font-geist-sans")
          .trim() || "Geist, ui-sans-serif, system-ui, sans-serif";

      const styledTraces = spec.data.map((trace, index) => {
        const nextTrace = { ...trace };
        const color = CYAN_PALETTE[index % CYAN_PALETTE.length];

        if (!nextTrace.marker || typeof nextTrace.marker !== "object") {
          nextTrace.marker = { color };
        } else {
          const marker = nextTrace.marker as Record<string, unknown>;
          if (!marker.color) {
            nextTrace.marker = { ...marker, color };
          }
        }

        if (nextTrace.type === "scatter" || nextTrace.type === "line") {
          const line =
            nextTrace.line && typeof nextTrace.line === "object"
              ? (nextTrace.line as Record<string, unknown>)
              : {};
          if (!line.color) {
            nextTrace.line = { ...line, color };
          }
        }

        return nextTrace;
      });

      const existingLayout = spec.layout || {};
      const existingXAxis =
        typeof existingLayout.xaxis === "object" && existingLayout.xaxis !== null
          ? (existingLayout.xaxis as Record<string, unknown>)
          : {};
      const existingYAxis =
        typeof existingLayout.yaxis === "object" && existingLayout.yaxis !== null
          ? (existingLayout.yaxis as Record<string, unknown>)
          : {};
      const existingFont =
        typeof existingLayout.font === "object" && existingLayout.font !== null
          ? (existingLayout.font as Record<string, unknown>)
          : {};

      const darkLayout = {
        ...existingLayout,
        colorway: CYAN_PALETTE,
        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(0,0,0,0)",
        font: {
          ...existingFont,
          family: computedFont,
          color: "#fafafa",
          size: 12,
        },
        xaxis: {
          ...existingXAxis,
          gridcolor: "rgba(255,255,255,0.06)",
          zerolinecolor: "rgba(255,255,255,0.10)",
          tickfont: { color: "#a1a1aa", family: computedFont, size: 11 },
        },
        yaxis: {
          ...existingYAxis,
          gridcolor: "rgba(255,255,255,0.06)",
          zerolinecolor: "rgba(255,255,255,0.10)",
          tickfont: { color: "#a1a1aa", family: computedFont, size: 11 },
        },
        autosize: true,
        margin: { t: 40, r: 16, b: 48, l: 56 },
      };

      await Plotly.newPlot(
        node,
        styledTraces as unknown as Plotly.Data[],
        darkLayout as unknown as Partial<Plotly.Layout>,
        {
          responsive: true,
          displaylogo: false,
          ...(spec.config || {}),
        } as Partial<Plotly.Config>
      );

      if (active && node && typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          if (node && plotlyInstance) {
            plotlyInstance.Plots.resize(node);
          }
        });
        resizeObserver.observe(node);
      }
    }

    renderPlot();

    return () => {
      active = false;
      resizeObserver?.disconnect();
      if (node && plotlyInstance) {
        plotlyInstance.purge(node);
      }
    };
  }, [spec]);

  return <div ref={containerRef} className="w-full min-h-[360px]" />;
}
