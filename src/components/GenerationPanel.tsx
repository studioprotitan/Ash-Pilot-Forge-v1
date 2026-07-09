import React, { useState } from 'react';
import { Cpu, Zap, Radio, Terminal, AlertCircle, Sparkles } from 'lucide-react';
import { GenerationState, SDFParams, DeformationParams } from '../types';

interface GenerationPanelProps {
  sdfParams: SDFParams;
  deformationParams: DeformationParams;
  genState: GenerationState;
  setGenState: React.Dispatch<React.SetStateAction<GenerationState>>;
}

export default function GenerationPanel({
  sdfParams,
  deformationParams,
  genState,
  setGenState,
}: GenerationPanelProps) {
  const [promptInput, setPromptInput] = useState('Vanguard Recon-04 Pilot');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Trigger the multi-stage Sparc3D AI forge reconstruction process
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setApiError(null);

    // Initial State: Start Latent Diffusion field calculations
    setGenState((prev) => ({
      ...prev,
      prompt: promptInput,
      status: 'generating',
      resolution: 16,
      reconstructionStep: 0,
    }));

    try {
      // Fetch telemetry, stats, and backstory from our backend
      const response = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: promptInput,
          sdfParams,
          deformationParams,
        }),
      });

      if (!response.ok) {
        throw new Error('Chassis Forge compiler failed to establish feed.');
      }

      const data = await response.json();

      // Begin procedural VAE upscaling animation mimicking 3D construction
      let currentStep = 0;
      const interval = setInterval(() => {
        currentStep += 4;

        if (currentStep <= 100) {
          // Progressively upscale sparse grids (16³ -> 64³ -> 256³ -> 1024³)
          let resolution: 16 | 64 | 256 | 1024 = 16;
          if (currentStep > 75) {
            resolution = 1024;
          } else if (currentStep > 50) {
            resolution = 256;
          } else if (currentStep > 25) {
            resolution = 64;
          }

          setGenState((prev) => ({
            ...prev,
            status: 'reconstructing',
            resolution,
            reconstructionStep: currentStep,
            sparseDensity: Math.floor(25 + (currentStep * 0.45)), // growing sparse voxel fill
          }));
        } else {
          clearInterval(interval);
          // Complete and populate real or mock Gemini data
          setGenState((prev) => ({
            ...prev,
            status: 'completed',
            resolution: 1024,
            backstory: data.backstory,
            pilotStats: data.pilotStats,
            recommendations: data.recommendations,
          }));
          setLoading(false);
        }
      }, 100);

    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Compiler offline.');
      setGenState((prev) => ({
        ...prev,
        status: 'error',
      }));
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 bg-[#0f172a]/70 backdrop-blur-md p-6 rounded-2xl border border-slate-800 h-full overflow-y-auto" id="generation-panel">
      {/* Panel Header */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <Cpu className="w-5 h-5 text-amber-500 animate-pulse" />
        <h2 className="font-display font-semibold tracking-wide text-md text-slate-100 uppercase">
          Sparconv-VAE Construction
        </h2>
      </div>

      {/* Generation Prompt Input Form */}
      <form onSubmit={handleGenerate} className="flex flex-col gap-3">
        <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">
          Pilot Designation & Suit Spec
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="e.g. Solar Wind Heavy Skirmisher..."
            disabled={loading}
            className="flex-1 px-3 py-2 bg-slate-900 border border-slate-800 focus:border-amber-500/50 rounded-lg text-sm text-slate-200 outline-none transition-all font-mono"
            id="pilot-designation-input"
          />
          <button
            type="submit"
            disabled={loading}
            className={`px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 rounded-lg font-mono font-medium text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/10 ${
              loading ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            id="btn-forge-compile"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            {loading ? 'Forging...' : 'Forge'}
          </button>
        </div>
      </form>

      {/* Progress Status Display */}
      {genState.status !== 'idle' && (
        <div className="bg-[#1e293b]/40 border border-slate-800 rounded-xl p-4 flex flex-col gap-2.5">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-slate-400">Diffusion Status:</span>
            <span
              className={`font-semibold uppercase tracking-wider ${
                genState.status === 'completed'
                  ? 'text-cyan-400'
                  : genState.status === 'error'
                  ? 'text-rose-400'
                  : 'text-amber-400 animate-pulse'
              }`}
            >
              {genState.status === 'generating' && 'Diffusion Active'}
              {genState.status === 'reconstructing' && `Marching Cubes (${genState.resolution}³)`}
              {genState.status === 'completed' && 'SDF Converged'}
              {genState.status === 'error' && 'Compiler Error'}
            </span>
          </div>

          {/* VAE Telemetry Bar */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-slate-950 rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r transition-all duration-200 ${
                  genState.status === 'completed'
                    ? 'from-cyan-500 to-teal-400 w-full'
                    : genState.status === 'error'
                    ? 'from-rose-500 to-red-600 w-full'
                    : 'from-amber-500 to-yellow-400'
                }`}
                style={
                  genState.status === 'generating'
                    ? { width: '25%' }
                    : genState.status === 'reconstructing'
                    ? { width: `${genState.reconstructionStep}%` }
                    : {}
                }
              />
            </div>
            <span className="text-xs font-mono text-slate-400 shrink-0 min-w-[32px] text-right">
              {genState.status === 'completed' ? '100%' : genState.status === 'generating' ? '15%' : `${genState.reconstructionStep}%`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800/60">
            <div>SPARSE_CUBES: {genState.resolution}³</div>
            <div>DENSITY_FILL: {genState.sparseDensity}%</div>
          </div>
        </div>
      )}

      {/* Diagnostics / Backstory Results Panel */}
      {genState.status === 'completed' && (
        <div className="flex-1 flex flex-col gap-4 overflow-hidden" id="diagnostics-results">
          {/* Backstory */}
          <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[140px] bg-slate-900/50 p-3 rounded-lg border border-slate-800/70">
            <div className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
              <Terminal className="w-3.5 h-3.5" />
              <span>Pilot Dossier & Backstory</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-line">
              {genState.backstory}
            </p>
          </div>

          {/* VAE Recommendations */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1 text-[11px] font-mono text-amber-400 uppercase tracking-wider">
              <Radio className="w-3.5 h-3.5" />
              <span>SDF Topology Optimizations</span>
            </div>
            <ul className="flex flex-col gap-1.5">
              {genState.recommendations?.map((rec, index) => (
                <li
                  key={index}
                  className="text-xs text-slate-400 bg-slate-900/30 px-3 py-2 rounded-md border border-slate-800/40 list-none font-sans flex gap-2 items-start"
                >
                  <span className="text-amber-500 shrink-0 font-bold font-mono">0{index + 1}</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Error View */}
      {genState.status === 'error' && (
        <div className="bg-rose-950/20 border border-rose-800/40 text-rose-300 p-4 rounded-xl flex gap-2.5 items-start">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-500" />
          <div className="flex flex-col gap-1">
            <span className="text-xs font-mono font-medium uppercase">Compilation Fail</span>
            <span className="text-xs text-rose-400 font-sans">{apiError || 'Chassis telemetry feed was lost.'}</span>
          </div>
        </div>
      )}

      {/* Standby State Instructions */}
      {genState.status === 'idle' && (
        <div className="flex-1 flex flex-col justify-center items-center text-center p-6 border border-dashed border-slate-800 rounded-2xl bg-slate-950/30">
          <Zap className="w-8 h-8 text-slate-600 mb-2.5" />
          <h3 className="text-xs font-mono text-slate-400 uppercase mb-1">Standby Mode</h3>
          <p className="text-xs text-slate-500 max-w-[240px] leading-relaxed">
            Specify pilot traits above and compile to scatter signed distance fields onto a 1024³ sparse cube grid.
          </p>
        </div>
      )}
    </div>
  );
}
