import React, { useMemo } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Activity, Radio, Thermometer, ShieldAlert, Cpu } from 'lucide-react';
import { GenerationState, SDFParams, ConvergencePoint } from '../types';

interface HUDDisplayProps {
  genState: GenerationState;
  sdfParams: SDFParams;
}

export default function HUDDisplay({ genState, sdfParams }: HUDDisplayProps) {

  // Generate dynamic, reactive chart data representing SDF training convergence
  const convergenceData: ConvergencePoint[] = useMemo(() => {
    const data: ConvergencePoint[] = [];
    const baseError = 0.5 * (sdfParams.sphereRadius + sdfParams.boxWidth) * (1 - sdfParams.blendSmoothness * 0.5);

    // Generate 10 training/fitting iterations
    for (let i = 1; i <= 10; i++) {
      const iterWeight = Math.exp(-i * 0.4);
      // SDF error reduces as optimization progresses
      const sdfError = Number((baseError * iterWeight + 0.02).toFixed(4));
      // Mesh density expands and stabilizes
      const meshDensity = Number((72 + (20 * (1 - iterWeight)) + (sdfParams.blendSmoothness * 5)).toFixed(1));
      // Sync ratio climbs
      const syncRatio = Number((60 + (35 * (1 - iterWeight))).toFixed(1));

      data.push({
        iteration: i * 5, // steps of 5 iterations
        sdfError,
        meshDensity,
        syncRatio,
      });
    }
    return data;
  }, [sdfParams]);

  // Read diagnostics (defaults to idle states if not generated yet)
  const stats = genState.pilotStats;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full bg-[#090d16]/90 border border-slate-800 p-5 rounded-2xl scifi-border-cyan" id="hud-display-telemetry">
      
      {/* Vitals & Pilot Synchronization Gauges (Left Side) */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <span className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
            Pilot Neural Sync Diagnostics
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Neural Sync Gauge */}
          <div className="flex flex-col items-center justify-center bg-slate-950/50 p-4 rounded-xl border border-slate-800/50 relative group cursor-help transition-all hover:border-cyan-500/40 hover:bg-slate-950/80">
            <div className="absolute top-2 left-2 text-[8px] font-mono text-slate-500">FEED_01</div>
            
            {/* Tooltip Content */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 bg-slate-950/95 border border-cyan-500/30 text-slate-300 text-[10px] font-mono rounded-lg p-2.5 shadow-xl shadow-cyan-950/40 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 z-50 backdrop-blur-md">
              <div className="text-cyan-400 font-bold border-b border-cyan-500/20 pb-1 mb-1.5 flex items-center justify-between">
                <span>[SYSTEM_DIAGNOSTIC]</span>
                <span className="text-[8px] text-cyan-500 font-bold">FEED_01</span>
              </div>
              <p className="leading-relaxed text-slate-300 font-medium">
                Measures the alignment rate between the pilot's cerebral motor cortex and the suit's synthetic muscle fibers. Higher synchronization improves tactical agility, physical reflexes, and action feedback speeds.
              </p>
              {/* Tooltip Arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-950" />
            </div>

            {/* Circular Gauge SVG */}
            <div className="relative w-20 h-20 flex items-center justify-center my-1">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="rgba(30, 41, 59, 0.5)"
                  strokeWidth="6"
                  fill="transparent"
                />
                {/* Active Level Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#06b6d4"
                  strokeWidth="6"
                  fill="transparent"
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * stats.syncSpeed) / 100}
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-sm font-mono font-bold text-cyan-400 scifi-glow-cyan">{stats.syncSpeed}%</span>
                <span className="text-[8px] font-mono text-slate-500">SYNC_SPD</span>
              </div>
            </div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest mt-1">Neural Sync</span>
          </div>

          {/* Thermal Load Gauge */}
          <div className="flex flex-col items-center justify-center bg-slate-950/50 p-4 rounded-xl border border-slate-800/50 relative group cursor-help transition-all hover:border-amber-500/40 hover:bg-slate-950/80">
            <div className="absolute top-2 left-2 text-[8px] font-mono text-slate-500">FEED_02</div>
            
            {/* Tooltip Content */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 bg-slate-950/95 border border-amber-500/30 text-slate-300 text-[10px] font-mono rounded-lg p-2.5 shadow-xl shadow-amber-950/40 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 z-50 backdrop-blur-md">
              <div className="text-amber-400 font-bold border-b border-amber-500/20 pb-1 mb-1.5 flex items-center justify-between">
                <span>[SYSTEM_DIAGNOSTIC]</span>
                <span className="text-[8px] text-amber-500 font-bold">FEED_02</span>
              </div>
              <p className="leading-relaxed text-slate-300 font-medium">
                Monitors cockpit heat dissipation and thermostatic core load. High environmental temperatures or prolonged physical stress deplete this thermal buffer, requiring active cooling cycles.
              </p>
              {/* Tooltip Arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-950" />
            </div>

            <div className="flex items-center gap-1.5 my-4">
              <Thermometer className="w-5 h-5 text-amber-500 animate-pulse" />
              <div className="flex flex-col">
                <span className="text-sm font-mono font-bold text-amber-500 scifi-glow-amber">
                  {stats.thermalResistance}°C
                </span>
                <span className="text-[8px] font-mono text-slate-500">THRESHOLD</span>
              </div>
            </div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest mt-2">Thermal Cap</span>
          </div>

          {/* Radiation Filter Efficiency */}
          <div className="flex flex-col justify-between bg-slate-950/50 p-4 rounded-xl border border-slate-800/50 relative group cursor-help transition-all hover:border-emerald-500/40 hover:bg-slate-950/80">
            <div className="absolute top-2 left-2 text-[8px] font-mono text-slate-500">FEED_03</div>
            
            {/* Tooltip Content */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 bg-slate-950/95 border border-emerald-500/30 text-slate-300 text-[10px] font-mono rounded-lg p-2.5 shadow-xl shadow-emerald-950/40 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 z-50 backdrop-blur-md">
              <div className="text-emerald-400 font-bold border-b border-emerald-500/20 pb-1 mb-1.5 flex items-center justify-between">
                <span>[SYSTEM_DIAGNOSTIC]</span>
                <span className="text-[8px] text-emerald-500 font-bold">FEED_03</span>
              </div>
              <p className="leading-relaxed text-slate-300 font-medium">
                Calculates environmental filtration efficiency against radioactive dust, biochemical particulates, and toxic gas concentrations. Ensures clean oxygen mixture in hostile zones.
              </p>
              {/* Tooltip Arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-950" />
            </div>

            <div className="mt-4 mb-2 flex flex-col">
              <span className="text-xl font-mono font-bold text-emerald-400">
                {stats.radiationFilter}%
              </span>
              <span className="text-[8px] font-mono text-emerald-500 uppercase">Rad Shielding OK</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Atmosphere Filter</span>
          </div>

          {/* Neural Load State */}
          <div className="flex flex-col justify-between bg-slate-950/50 p-4 rounded-xl border border-slate-800/50 relative group cursor-help transition-all hover:border-rose-500/40 hover:bg-slate-950/80">
            <div className="absolute top-2 left-2 text-[8px] font-mono text-slate-500">FEED_04</div>
            
            {/* Tooltip Content */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 bg-slate-950/95 border border-rose-500/30 text-slate-300 text-[10px] font-mono rounded-lg p-2.5 shadow-xl shadow-rose-950/40 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 z-50 backdrop-blur-md">
              <div className="text-rose-400 font-bold border-b border-rose-500/20 pb-1 mb-1.5 flex items-center justify-between">
                <span>[SYSTEM_DIAGNOSTIC]</span>
                <span className="text-[8px] text-rose-500 font-bold">FEED_04</span>
              </div>
              <p className="leading-relaxed text-slate-300 font-medium">
                Tracks active brainwave stress and cognitive fatigue during pilot synchronization. Operating above 35% triggers visual feed warnings and local nervous safety overrides.
              </p>
              {/* Tooltip Arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-950" />
            </div>

            <div className="mt-4 mb-2 flex flex-col">
              <div className="flex items-center gap-1">
                <span className={`text-xl font-mono font-bold ${stats.neuralLoad > 35 ? 'text-rose-400' : 'text-slate-200'}`}>
                  {stats.neuralLoad}%
                </span>
                {stats.neuralLoad > 35 && <ShieldAlert className="w-4 h-4 text-rose-500 animate-bounce" />}
              </div>
              <span className="text-[8px] font-mono text-slate-500 uppercase">Active Brainwave stress</span>
            </div>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">Neural Load</span>
          </div>
        </div>
      </div>

      {/* Differentiable Marching Cubes SDF Optimization Convergence Graph (Right Side) */}
      <div className="lg:col-span-7 flex flex-col gap-3">
        <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-amber-500" />
            <span className="font-display text-xs font-semibold uppercase tracking-wider text-slate-200">
              Differentiable Sparcubes Optimization Curve
            </span>
          </div>
          <span className="text-[9px] font-mono text-slate-500">1024³ MARCHING_CUBES SOLVER</span>
        </div>

        {/* Recharts Area Chart Container */}
        <div className="w-full h-[190px]" id="sdf-recharts-container">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={convergenceData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
              <defs>
                {/* Gradient for SDF Error curve */}
                <linearGradient id="colorSdfError" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.01} />
                </linearGradient>
                {/* Gradient for Lattice Mesh convergence */}
                <linearGradient id="colorLattice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <XAxis
                dataKey="iteration"
                stroke="#475569"
                fontSize={10}
                tickLine={false}
                label={{ value: 'FIT_ITERATIONS', position: 'insideBottom', offset: -5, fill: '#475569', fontSize: 8 }}
              />
              <YAxis
                stroke="#475569"
                fontSize={9}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'JetBrains Mono, monospace',
                  color: '#f8fafc',
                }}
              />
              <Legend verticalAlign="top" height={24} iconSize={8} wrapperStyle={{ fontSize: '10px', fontFamily: 'JetBrains Mono' }} />

              <Area
                type="monotone"
                dataKey="sdfError"
                name="SDF Distance Loss (Error)"
                stroke="#f59e0b"
                fillOpacity={1}
                fill="url(#colorSdfError)"
                strokeWidth={1.5}
              />
              <Area
                type="monotone"
                dataKey="meshDensity"
                name="Surface Topology Convergence (%)"
                stroke="#06b6d4"
                fillOpacity={1}
                fill="url(#colorLattice)"
                strokeWidth={1.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
