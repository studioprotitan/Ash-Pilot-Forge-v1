import React, { useEffect, useRef, useMemo } from "react";
import * as d3 from "d3";
import { Activity, ShieldAlert, Heart, TrendingUp } from "lucide-react";

export interface DataPoint {
  index: number;
  value: number;
  timestamp: string;
}

interface SyncMetricD3ChartProps {
  data: DataPoint[];
  activeEmotion: string;
}

export const SyncMetricD3Chart: React.FC<SyncMetricD3ChartProps> = ({
  data,
  activeEmotion
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Compute live analytical summaries from history
  const { latestValue, avgValue, maxValue, statusText, statusColor, strokeColor } = useMemo(() => {
    if (data.length === 0) {
      return {
        latestValue: 0,
        avgValue: 0,
        maxValue: 0,
        statusText: "OFFLINE",
        statusColor: "text-slate-500 bg-slate-950/40 border-slate-900",
        strokeColor: "#38bdf8" // cyan-400
      };
    }

    const values = data.map((d) => d.value);
    const latest = values[values.length - 1];
    const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
    const max = Math.max(...values);

    let status = "STABLE";
    let color = "text-emerald-400 bg-emerald-950/30 border-emerald-900/40";
    let stroke = "#06b6d4"; // cyan-500

    if (latest > 55) {
      status = "CRITICAL LIMIT";
      color = "text-rose-400 bg-rose-950/40 border-rose-900/60 animate-pulse";
      stroke = "#f43f5e"; // rose-500
    } else if (latest > 35) {
      status = "STRESS ELEVATED";
      color = "text-amber-400 bg-amber-950/30 border-amber-900/40";
      stroke = "#f59e0b"; // amber-500
    } else {
      // Color matching based on emotion or defaults
      if (activeEmotion === "Angry" || activeEmotion === "Fear") {
        stroke = "#ef4444";
      } else if (activeEmotion === "Curious" || activeEmotion === "Inspired") {
        stroke = "#a855f7"; // purple
      } else {
        stroke = "#06b6d4"; // cyan
      }
    }

    return {
      latestValue: latest,
      avgValue: Math.round(avg),
      maxValue: max,
      statusText: status,
      statusColor: color,
      strokeColor: stroke
    };
  }, [data, activeEmotion]);

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // Clean redraw on each data frame update for stability

    const width = 500;
    const height = 180;
    const margin = { top: 15, right: 15, bottom: 25, left: 35 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Outer group
    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Define Scales
    const xScale = d3
      .scaleLinear()
      .domain([d3.min(data, (d) => d.index) || 0, d3.max(data, (d) => d.index) || 0])
      .range([0, innerWidth]);

    const yScale = d3
      .scaleLinear()
      .domain([0, 100]) // Neural load is always percentage 0-100
      .range([innerHeight, 0]);

    // Area gradients
    const gradientId = "d3-area-grad";
    const defs = svg.append("defs");
    const linearGrad = defs
      .append("linearGradient")
      .attr("id", gradientId)
      .attr("x1", "0%")
      .attr("y1", "0%")
      .attr("x2", "0%")
      .attr("y2", "100%");

    linearGrad
      .append("stop")
      .attr("offset", "0%")
      .attr("stop-color", strokeColor)
      .attr("stop-opacity", 0.3);

    linearGrad
      .append("stop")
      .attr("offset", "100%")
      .attr("stop-color", strokeColor)
      .attr("stop-opacity", 0.0);

    // Draw gridlines
    const yGridValues = [25, 50, 75, 100];
    g.selectAll(".grid-line")
      .data(yGridValues)
      .enter()
      .append("line")
      .attr("class", "grid-line")
      .attr("x1", 0)
      .attr("x2", innerWidth)
      .attr("y1", (d) => yScale(d))
      .attr("y2", (d) => yScale(d))
      .attr("stroke", "#1e293b")
      .attr("stroke-dasharray", "3,3")
      .attr("stroke-width", 0.8);

    // Draw Axes labels and lines
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(5)
      .tickFormat(() => "") // Hide index numbers for a cleaner tactical vibe
      .tickSize(0);

    const yAxis = d3
      .axisLeft(yScale)
      .tickValues([0, 25, 50, 75, 100])
      .tickFormat((d) => `${d}%`)
      .tickSize(0);

    // Render X Axis
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(xAxis)
      .select(".domain")
      .attr("stroke", "#334155")
      .attr("stroke-width", 1);

    // Render Y Axis
    const yAxisG = g.append("g").call(yAxis);
    yAxisG.select(".domain").attr("stroke", "none");
    yAxisG
      .selectAll("text")
      .attr("fill", "#64748b")
      .attr("font-family", "JetBrains Mono, monospace")
      .attr("font-size", "8.5px")
      .attr("dx", "-4px");

    // Area path under the curve
    const areaGenerator = d3
      .area<DataPoint>()
      .x((d) => xScale(d.index))
      .y0(innerHeight)
      .y1((d) => yScale(d.value))
      .curve(d3.curveMonotoneX);

    g.append("path")
      .datum(data)
      .attr("class", "area")
      .attr("d", areaGenerator)
      .attr("fill", `url(#${gradientId})`);

    // Main line path
    const lineGenerator = d3
      .line<DataPoint>()
      .x((d) => xScale(d.index))
      .y((d) => yScale(d.value))
      .curve(d3.curveMonotoneX);

    g.append("path")
      .datum(data)
      .attr("class", "line")
      .attr("d", lineGenerator)
      .attr("fill", "none")
      .attr("stroke", strokeColor)
      .attr("stroke-width", 2)
      .attr("stroke-linecap", "round");

    // Dynamic Scanning Pulse dot on latest item
    const latestPt = data[data.length - 1];
    if (latestPt) {
      const pulseGroup = g.append("g")
        .attr("transform", `translate(${xScale(latestPt.index)},${yScale(latestPt.value)})`);

      // Outer breathing ring
      pulseGroup.append("circle")
        .attr("r", 7)
        .attr("fill", "none")
        .attr("stroke", strokeColor)
        .attr("stroke-width", 1)
        .attr("opacity", 0.8)
        .append("animate")
        .attr("attributeName", "r")
        .attr("values", "4;10")
        .attr("dur", "1.5s")
        .attr("repeatCount", "indefinite");

      // Inner solid core
      pulseGroup.append("circle")
        .attr("r", 3.5)
        .attr("fill", strokeColor);
    }

  }, [data, strokeColor]);

  return (
    <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden backdrop-blur-md flex flex-col justify-between" id="d3-neural-sync-panel">
      {/* Decorative top shine */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />

      {/* Header section with telemetry tags */}
      <div className="flex items-center justify-between mb-4 border-b border-slate-800/60 pb-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
          <h3 className="text-xs font-mono font-bold tracking-widest text-slate-300 uppercase">
            Cerebral Neural Load (D3 Live telemetry)
          </h3>
        </div>
        <span className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">
          SYS_STREAM: ONLINE
        </span>
      </div>

      {/* Numeric readouts grid */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        <div className="bg-slate-950/60 border border-slate-900 rounded p-2 text-center">
          <span className="block text-[8px] font-mono text-slate-500 uppercase">CURRENT</span>
          <span className={`text-sm font-mono font-bold ${latestValue > 35 ? 'text-rose-400' : 'text-cyan-400'}`}>
            {latestValue}%
          </span>
        </div>
        <div className="bg-slate-950/60 border border-slate-900 rounded p-2 text-center">
          <span className="block text-[8px] font-mono text-slate-500 uppercase">AVERAGE</span>
          <span className="text-sm font-mono font-bold text-slate-200">
            {avgValue}%
          </span>
        </div>
        <div className="bg-slate-950/60 border border-slate-900 rounded p-2 text-center">
          <span className="block text-[8px] font-mono text-slate-500 uppercase">MAX_PEAK</span>
          <span className="text-sm font-mono font-bold text-amber-500">
            {maxValue}%
          </span>
        </div>
        <div className="bg-slate-950/60 border border-slate-900 rounded p-2 flex flex-col justify-center items-center">
          <span className="block text-[7.5px] font-mono text-slate-500 uppercase mb-0.5">HEALTH</span>
          <span className={`text-[8px] font-mono font-bold border px-1 rounded uppercase truncate max-w-full text-center ${statusColor}`}>
            {statusText}
          </span>
        </div>
      </div>

      {/* SVG Canvas for D3 Line graph */}
      <div className="w-full bg-[#050811] rounded-lg border border-slate-900 relative p-1.5 h-36">
        <svg
          ref={svgRef}
          viewBox="0 0 500 180"
          className="w-full h-full"
        />

        {/* Ambient watermark inside the chart */}
        <div className="absolute top-2 right-2 text-[7px] font-mono text-slate-700 pointer-events-none select-none tracking-widest uppercase">
          COGNITIVE_FREQUENCY_HERTZ
        </div>
      </div>

      {/* Footer descriptor */}
      <div className="mt-3 text-[9.5px] font-mono text-slate-400 flex items-center gap-1.5 leading-normal">
        <TrendingUp className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
        <span>
          Real-time cognitive fluctuation index linked to the Pilot's active baseline:{" "}
          <strong className="text-slate-200">{activeEmotion}</strong> state.
        </span>
      </div>
    </div>
  );
};
