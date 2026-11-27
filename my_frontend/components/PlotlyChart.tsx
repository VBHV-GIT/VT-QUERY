"use client";

import { useEffect, useRef } from "react";
import type { PlotlyChartSpec } from "@/hooks/useVTQueryStream";

interface PlotlyChartProps {
  spec: PlotlyChartSpec;
}

export function PlotlyChart({ spec }: PlotlyChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    let plotlyInstance: typeof import("plotly.js-dist-min") | null = null;
    const node = containerRef.current;

    async function renderPlot() {
      if (!node) return;
      const Plotly = await import("plotly.js-dist-min");
      if (!active || !node) return;
      plotlyInstance = Plotly;

      const darkLayout = {
        ...spec.layout,
        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(15,23,42,0.45)",
        font: {
          color: "#e2e8f0",
          ...(typeof spec.layout?.font === "object" && spec.layout.font !== null
            ? (spec.layout.font as Record<string, unknown>)
            : {}),
        },
        xaxis: {
          gridcolor: "rgba(148,163,184,0.15)",
          zerolinecolor: "rgba(148,163,184,0.2)",
          ...(typeof spec.layout?.xaxis === "object" && spec.layout.xaxis !== null
            ? (spec.layout.xaxis as Record<string, unknown>)
            : {}),
        },
        yaxis: {
          gridcolor: "rgba(148,163,184,0.15)",
          zerolinecolor: "rgba(148,163,184,0.2)",
          ...(typeof spec.layout?.yaxis === "object" && spec.layout.yaxis !== null
            ? (spec.layout.yaxis as Record<string, unknown>)
            : {}),
        },
        autosize: true,
        margin: { t: 48, r: 24, b: 48, l: 56 },
      };

      await Plotly.newPlot(
        node,
        spec.data as unknown as Plotly.Data[],
        darkLayout as unknown as Partial<Plotly.Layout>,
        {
          responsive: true,
          displaylogo: false,
          ...(spec.config || {}),
        } as Partial<Plotly.Config>
      );
    }

    renderPlot();

    return () => {
      active = false;
      if (node && plotlyInstance) {
        plotlyInstance.purge(node);
      }
    };
  }, [spec]);

  return <div ref={containerRef} className="w-full min-h-[360px]" />;
}
