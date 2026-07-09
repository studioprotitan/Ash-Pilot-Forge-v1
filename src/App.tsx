import React, { useState, useEffect } from 'react';
import { Sparkles, Terminal, Cpu, FileText, ChevronRight, User, Zap, Brain, Compass, ShieldAlert } from 'lucide-react';
import ForgeCanvas from './components/ForgeCanvas';
import SDFControls from './components/SDFControls';
import GenerationPanel from './components/GenerationPanel';
import HUDDisplay from './components/HUDDisplay';
import HMIFaceForge from './components/HMIFaceForge';
import { CognitiveBrain } from './components/CognitiveBrain';
import { WeaponsForge } from './components/WeaponsForge';
import HeroLandingPage from './components/HeroLandingPage';
import AdvancedSettingsModal from './components/AdvancedSettingsModal';
import { SDFParams, DeformationParams, ForgePart, GenerationState, EnvironmentLighting } from './types';
import { localStorageService } from './services/storageService';

// Default modular parts list for procedurally forging our Ash Pilot Gear
const INITIAL_PARTS: ForgePart[] = [
  {
    id: 'base-shell',
    name: 'Chassis Core (Dome)',
    active: true,
    type: 'base',
    position: [0, 0, 0],
    scale: [1, 1, 1],
    material: { color: '#1e293b', metalness: 0.85, roughness: 0.15, emissive: '#000000', emissiveIntensity: 0 },
  },
  {
    id: 'visor-shield',
    name: 'Ocular Visor (Shield)',
    active: true,
    type: 'visor',
    position: [0, 0.15, 0.45],
    scale: [0.8, 0.6, 0.8],
    material: { color: '#090d16', metalness: 0.95, roughness: 0.05, emissive: '#06b6d4', emissiveIntensity: 1.2 },
  },
  {
    id: 'oxygen-filters',
    name: 'Side Gas Filters',
    active: true,
    type: 'filter',
    position: [0, 0, 0],
    scale: [1, 1, 1],
    material: { color: '#1e293b', metalness: 0.7, roughness: 0.3, emissive: '#000000', emissiveIntensity: 0 },
    mirror: true,
  },
  {
    id: 'comms-antenna',
    name: 'Sensors Antenna Array',
    active: true,
    type: 'antenna',
    position: [0, 0, 0],
    scale: [1, 1, 1],
    material: { color: '#0f172a', metalness: 0.9, roughness: 0.2, emissive: '#06b6d4', emissiveIntensity: 1.5 },
    mirror: false,
  },
  {
    id: 'neck-harness',
    name: 'Bottom Neck Collar',
    active: true,
    type: 'neck',
    position: [0, -0.85, 0],
    scale: [1, 0.95, 1],
    material: { color: '#090d16', metalness: 0.8, roughness: 0.2, emissive: '#0d1b2a', emissiveIntensity: 0.5 },
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'hub' | 'helmet' | 'face' | 'brain' | 'weapon'>('hub');
  const [activeEmotion, setActiveEmotion] = useState<string>('Calm');
  const [isAdvancedModalOpen, setIsAdvancedModalOpen] = useState(false);

  // Signed Distance Fields States
  const [sdfParams, setSdfParams] = useState<SDFParams>({
    sphereRadius: 1.15,
    boxWidth: 1.0,
    blendSmoothness: 0.4,
    surfaceThreshold: 0.5,
  });

  // Vector Deformation Fields States
  const [deformationParams, setDeformationParams] = useState<DeformationParams>({
    twist: 0.0,
    bend: 0.0,
    inflate: 0.0,
    noiseFreq: 0.5,
    noiseAmp: 0.1,
  });

  // Environment Lighting State
  const [lighting, setLighting] = useState<EnvironmentLighting>({
    ambientIntensity: 0.5,
    dirIntensity: 1.2,
    dirColor: '#ffffff',
    dirPosition: [5, 8, 5],
    pointColor: '#06b6d4',
    pointIntensity: 0.6,
  });

  // Modular parts list
  const [parts, setParts] = useState<ForgePart[]>(() => {
    const saved = localStorageService.loadCurrentPartsState();
    return saved || INITIAL_PARTS;
  });

  // Active selected part for individual material customizing and pulsing
  const [selectedPartId, setSelectedPartId] = useState<string>('visor-shield');

  // Pulse trigger state to animate emissive on part selection or modification
  const [pulseTrigger, setPulseTrigger] = useState<{ partId: string; timestamp: number }>({
    partId: 'visor-shield',
    timestamp: Date.now(),
  });

  // Helper to trigger pulse
  const triggerPulse = (partId: string) => {
    setPulseTrigger({
      partId,
      timestamp: Date.now(),
    });
  };

  // Auto-save parts state when modified
  useEffect(() => {
    localStorageService.saveCurrentPartsState(parts);
  }, [parts]);

  // VAE Generative State
  const [genState, setGenState] = useState<GenerationState>({
    prompt: '',
    status: 'idle',
    resolution: 1024,
    backstory: '',
    pilotStats: {
      syncSpeed: 96,
      thermalResistance: 1650,
      radiationFilter: 98.2,
      neuralLoad: 22,
    },
    reconstructionStep: 0,
    sparseDensity: 32,
  });

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col font-sans scifi-grid-bg relative selection:bg-cyan-500/30 selection:text-cyan-200">
      
      {/* Decorative top header status lines */}
      <div className="absolute top-0 left-0 w-full h-[1.5px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent z-40" />

      {/* Main Glass Header */}
      <header className="border-b border-slate-800/80 bg-[#080d1a]/85 backdrop-blur-md px-6 py-4 flex flex-col lg:flex-row justify-between items-center gap-4 z-30">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-cyan-500 to-indigo-500 p-2 rounded-xl border border-cyan-400/20 shadow-lg shadow-cyan-500/10 shrink-0">
            <Cpu className="w-5 h-5 text-slate-950" />
          </div>
          <div className="flex flex-col">
            <h1 className="font-display font-bold tracking-wider text-lg bg-gradient-to-r from-slate-100 via-cyan-100 to-cyan-400 bg-clip-text text-transparent flex items-center gap-2">
              Genesis Verse <span className="text-slate-500 font-mono text-xs font-normal shrink-0">V1.0</span>
              <ChevronRight className="w-4 h-4 text-slate-600 shrink-0 hidden sm:inline" />
              <span className="text-sm text-cyan-400/80 font-mono font-medium hidden sm:inline">ASH_PILOT_FORGE</span>
            </h1>
            <p className="text-[11px] font-mono text-slate-500 uppercase tracking-widest hidden sm:block">
              Genesis Verse & Construction VAE Suite
            </p>
          </div>
        </div>

        {/* Dynamic Navigation Switcher between Suit, Face, Brain, and Weapons Forge */}
        <div className="flex bg-slate-950/90 p-1 rounded-xl border border-slate-800 shadow-inner flex-nowrap overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] justify-start lg:justify-center gap-1 max-w-full relative">
          <button
            onClick={() => setActiveTab('hub')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-1.5 shrink-0 ${
              activeTab === 'hub'
                ? 'bg-[#06b6d4]/15 text-cyan-400 border border-cyan-500/20 shadow-md'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
            id="tab-neural-hub"
          >
            <Compass className="w-3.5 h-3.5 text-cyan-400" />
            Neural Hub
          </button>
          <button
            onClick={() => setActiveTab('helmet')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-1.5 shrink-0 ${
              activeTab === 'helmet'
                ? 'bg-[#06b6d4]/15 text-cyan-400 border border-cyan-500/20 shadow-md'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
            id="tab-helmet-forge"
          >
            <Cpu className="w-3.5 h-3.5" />
            Suit Forge
          </button>
          <button
            onClick={() => setActiveTab('face')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-1.5 shrink-0 ${
              activeTab === 'face'
                ? 'bg-[#06b6d4]/15 text-cyan-400 border border-cyan-500/20 shadow-md'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
            id="tab-pilot-hmi-forge"
          >
            <User className="w-3.5 h-3.5" />
            Pilot HMI Forge
          </button>
          <button
            onClick={() => setActiveTab('brain')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-1.5 shrink-0 ${
              activeTab === 'brain'
                ? 'bg-[#06b6d4]/15 text-cyan-400 border border-cyan-500/20 shadow-md'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
            id="tab-cognitive-brain"
          >
            <Brain className="w-3.5 h-3.5 text-indigo-400" />
            Cognitive Brain
          </button>
          <button
            onClick={() => setActiveTab('weapon')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-1.5 shrink-0 ${
              activeTab === 'weapon'
                ? 'bg-[#06b6d4]/15 text-cyan-400 border border-cyan-500/20 shadow-md'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
            id="tab-weapons-forge"
          >
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            Weapons Forge
          </button>
        </div>

        {/* Advanced Settings with Developer Access Key Requirement */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAdvancedModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-slate-900 to-[#0d152b] hover:from-slate-850 hover:to-slate-900 border border-slate-800 hover:border-cyan-500/20 rounded-lg text-xs font-mono transition-all text-slate-300 hover:text-cyan-400 font-bold group"
            id="btn-advanced-settings"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
            Advanced Settings
          </button>
          <div className="hidden lg:flex items-center gap-2 text-[10px] font-mono text-slate-500 border-l border-slate-800 pl-4">
            <Terminal className="w-3.5 h-3.5" />
            <span>DOMAIN_COORD: CONNECTED</span>
          </div>
        </div>
      </header>

      {/* Primary Dashboard Panel Workspace */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 lg:p-6 overflow-hidden">
        {activeTab === 'hub' ? (
          <div className="w-full h-full animate-fade-in">
            <HeroLandingPage onEnter={() => setActiveTab('helmet')} />
          </div>
        ) : activeTab === 'helmet' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
            {/* Left Column: SDF sculpting & modular part modifiers (3/12 cols) */}
            <section className="lg:col-span-3 flex flex-col h-full overflow-hidden" aria-label="Sculpting Controls">
              <SDFControls
                sdfParams={sdfParams}
                setSdfParams={setSdfParams}
                deformationParams={deformationParams}
                setDeformationParams={setDeformationParams}
                parts={parts}
                setParts={setParts}
                lighting={lighting}
                setLighting={setLighting}
                selectedPartId={selectedPartId}
                setSelectedPartId={setSelectedPartId}
                triggerPulse={triggerPulse}
              />
            </section>

            {/* Center Column: WebGL Interactive 3D Editor + Cockpit Telemetry HUD underneath (6/12 cols) */}
            <section className="lg:col-span-6 flex flex-col gap-6 h-full overflow-hidden" aria-label="Interactive Editor">
              <div className="flex-1 min-h-[380px] lg:min-h-0 relative">
                <ForgeCanvas
                  sdfParams={sdfParams}
                  deformationParams={deformationParams}
                  parts={parts}
                  genState={genState}
                  lighting={lighting}
                  selectedPartId={selectedPartId}
                  pulseTrigger={pulseTrigger}
                />
              </div>
              
              <HUDDisplay
                genState={genState}
                sdfParams={sdfParams}
              />
            </section>

            {/* Right Column: AI generative pilot dossier compiler (3/12 cols) */}
            <section className="lg:col-span-3 flex flex-col h-full overflow-hidden" aria-label="Generator Controls">
              <GenerationPanel
                sdfParams={sdfParams}
                deformationParams={deformationParams}
                genState={genState}
                setGenState={setGenState}
              />
            </section>
          </div>
        ) : activeTab === 'face' ? (
          <div className="w-full h-full animate-fade-in">
            <HMIFaceForge activeEmotion={activeEmotion} />
          </div>
        ) : activeTab === 'brain' ? (
          <div className="w-full h-full animate-fade-in">
            <CognitiveBrain
              sdfParams={sdfParams}
              deformationParams={deformationParams}
              activeEmotion={activeEmotion}
              onEmotionChange={setActiveEmotion}
            />
          </div>
        ) : (
          <div className="w-full h-full animate-fade-in">
            <WeaponsForge onAddLog={(msg, type) => console.log(`[WEAPONS_LOG] [${type || 'INFO'}] ${msg}`)} />
          </div>
        )}
      </main>

      {/* Decorative page margin footer */}
      <footer className="border-t border-slate-800/50 bg-[#040811] py-3.5 px-6 flex justify-between items-center z-10 font-mono text-[9px] text-slate-500">
        <div>GENESIS CUBES 1024³ SPARSE Marching Cubes GENERATION METHODOLOGY</div>
        <div className="flex gap-4">
          <span>LATENT_DIFFUSION: RUNNING</span>
          <span>GENESIS-VAE: ACTIVE</span>
        </div>
      </footer>

      {/* Advanced Security Settings 2FA Modal */}
      <AdvancedSettingsModal
        isOpen={isAdvancedModalOpen}
        onClose={() => setIsAdvancedModalOpen(false)}
      />

    </div>
  );
}
