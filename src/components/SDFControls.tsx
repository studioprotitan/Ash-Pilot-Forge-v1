import React, { useState } from 'react';
import { Sliders, Settings2, Shield, Eye, Layers, Binary, Sun, Sparkles, RotateCcw, FolderOpen, Save, Trash2, Plus, ChevronDown, ChevronUp, Download, Upload, Database, Check, AlertCircle, FlipHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SDFParams, DeformationParams, ForgePart, EnvironmentLighting, ForgeConfigProfile } from '../types';
import { localStorageService } from '../services/storageService';

interface TooltipData {
  title: string;
  formula: string;
  equation: string;
  impact: string;
  inputs: string;
}

const MATHEMATICAL_INSIGHTS: Record<string, TooltipData> = {
  sphereRadius: {
    title: "Spherical Dome Radius",
    formula: "f(p) = ||p|| - r",
    equation: "SDF_sphere(p, r) = sqrt(x² + y² + z²) - r",
    impact: "Determines the radial boundary of the primary dome shell. Adjusting this scale performs uniform isotropic expansion or contraction across all three physical dimensions.",
    inputs: "p ∈ ℝ³ (position vector), r (scalar radius)"
  },
  boxWidth: {
    title: "Lateral Box Expansion",
    formula: "f(p) = ||max(d, 0)|| + min(max(d_x, max(d_y, d_z)), 0)",
    equation: "d = |p| - b  (where b is box half-dimensions)",
    impact: "Sets the lateral width constraint. Enlarging this value extrudes the mesh outward along the X-axis, transforming the sphere into an elongated prismatic capsule.",
    inputs: "p ∈ ℝ³ (position vector), b = [w, h, d] (box bounds)"
  },
  blendSmoothness: {
    title: "Smooth Minimum Welding",
    formula: "smin(d1, d2, k) = d1 + d2 - sqrt((d1-d2)² + k²)",
    equation: "k = blend coefficient (hyperbolic smin)",
    impact: "Calculates the continuous smooth fillet union between the head sphere and lateral cheek boxes. Higher coefficients blend hard edges into clean aerodynamic fillets.",
    inputs: "d1, d2 (individual SDF values), k (weld index)"
  },
  twist: {
    title: "Torsional Field Twist",
    formula: "p'_x = x•cos(θ•z) - y•sin(θ•z) | p'_y = x•sin(θ•z) + y•cos(θ•z)",
    equation: "θ = twist_factor * height_ratio",
    impact: "Warps the space coordinates by a progressive rotation matrix about the vertical axis. The magnitude of angular twist is directly proportional to the node's altitude.",
    inputs: "p = [x, y, z] (input space), θ (torsion scalar)"
  },
  bend: {
    title: "Parabolic Space Bend",
    formula: "p'_y = y - k•x²",
    equation: "k = bending multiplier",
    impact: "Applies a quadratic coordinate displacement relative to lateral offset. Displaces central vertices down or up, producing an elegant aerodynamic parabolic swoop.",
    inputs: "p = [x, y, z] (input space), k (curvature intensity)"
  },
  inflate: {
    title: "Surface Normal Inflation",
    formula: "f(p) = SDF_base(p) - δ",
    equation: "δ = inflation thickness",
    impact: "Shifts the zero-level set of the combined distance field. Outwardly inflates or inwardly erodes the geometry shell evenly along its computed gradient vectors.",
    inputs: "SDF_base (original field value), δ (offset distance)"
  }
};

interface SliderWithMathTooltipProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  paramKey: string;
  accentColor: "cyan" | "amber";
  id: string;
}

function SliderWithMathTooltip({
  label,
  value,
  min,
  max,
  step,
  onChange,
  paramKey,
  accentColor,
  id
}: SliderWithMathTooltipProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const insight = MATHEMATICAL_INSIGHTS[paramKey];

  const themeColor = accentColor === "cyan" ? "text-cyan-400" : "text-amber-400";
  const bgClass = accentColor === "cyan" ? "accent-cyan-500" : "accent-amber-500";
  const labelGlow = accentColor === "cyan" ? "border-cyan-500/20 text-cyan-400 bg-cyan-950/20" : "border-amber-500/20 text-amber-400 bg-amber-950/20";

  return (
    <div 
      className="relative flex flex-col gap-1.5 group bg-slate-950/40 hover:bg-slate-950/70 p-3.5 rounded-xl border border-slate-900 transition-all duration-300"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div className="flex justify-between items-center text-xs font-mono">
        <div className="flex items-center gap-1.5 cursor-help">
          <span className="text-slate-300 group-hover:text-slate-100 transition-colors font-medium">
            {label}
          </span>
          <span className={`text-[8.5px] font-mono border px-1 py-0.5 rounded scale-90 ${labelGlow}`}>
            f(x)
          </span>
        </div>
        <span className={`${themeColor} font-bold tracking-wider`}>
          {value.toFixed(2)}
        </span>
      </div>

      <div className="relative mt-1">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className={`w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer ${bgClass}`}
          id={id}
          onFocus={() => setShowTooltip(true)}
          onBlur={() => setShowTooltip(false)}
        />
      </div>

      <AnimatePresence>
        {showTooltip && insight && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 8 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="overflow-hidden border-t border-slate-900/60 pt-2 flex flex-col gap-2"
          >
            {/* Header Info */}
            <div className="flex items-center gap-1.5 mt-0.5">
              <Binary className={`w-3.5 h-3.5 ${themeColor}`} />
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-200">
                {insight.title}
              </span>
            </div>

            {/* SDF Formula Box */}
            <div className="bg-[#050811]/90 rounded border border-slate-900 p-2 font-mono relative overflow-hidden">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b08_1px,transparent_1px),linear-gradient(to_bottom,#1e293b08_1px,transparent_1px)] bg-[size:10px_10px] pointer-events-none" />
              <div className="text-[9.5px] font-bold text-cyan-400 select-all relative z-10 break-all leading-normal">
                {insight.formula}
              </div>
              <div className="text-[8.5px] text-slate-500 mt-1 relative z-10 break-all leading-normal">
                {insight.equation}
              </div>
            </div>

            {/* Description & Impact */}
            <div className="text-[9.5px] font-mono text-slate-400 leading-normal">
              <span className="text-slate-300 font-semibold uppercase text-[8px] block mb-0.5 tracking-wider">Geometric Output:</span>
              {insight.impact}
            </div>

            {/* Coordinate / Variables Map */}
            <div className="text-[8px] font-mono text-slate-500 bg-slate-950 border border-slate-900 rounded px-1.5 py-0.5 w-max">
              <span className="text-slate-400 font-bold">Domain:</span> {insight.inputs}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SDFControlsProps {
  sdfParams: SDFParams;
  setSdfParams: React.Dispatch<React.SetStateAction<SDFParams>>;
  deformationParams: DeformationParams;
  setDeformationParams: React.Dispatch<React.SetStateAction<DeformationParams>>;
  parts: ForgePart[];
  setParts: React.Dispatch<React.SetStateAction<ForgePart[]>>;
  lighting: EnvironmentLighting;
  setLighting: React.Dispatch<React.SetStateAction<EnvironmentLighting>>;
  selectedPartId: string;
  setSelectedPartId: (id: string) => void;
  triggerPulse: (id: string) => void;
}

const COLOR_PRESETS = [
  { name: 'Ash Slate', base: '#1e293b', accent: '#06b6d4', emissive: '#06b6d4' },
  { name: 'Carbon Red', base: '#1e1b1b', accent: '#f43f5e', emissive: '#ef4444' },
  { name: 'Hazard Gold', base: '#2d2417', accent: '#f59e0b', emissive: '#f59e0b' },
  { name: 'Solar Glow', base: '#1e1e24', accent: '#a855f7', emissive: '#c084fc' },
  { name: 'Void Deep', base: '#090d16', accent: '#10b981', emissive: '#10b981' },
];

const LIGHTING_PRESETS = [
  {
    name: 'Cosmic Plasma',
    ambientIntensity: 0.25,
    dirIntensity: 1.4,
    dirColor: '#a855f7', // purple
    dirPosition: [4, 6, 5] as [number, number, number],
    pointColor: '#06b6d4', // cyan
    pointIntensity: 1.5,
  },
  {
    name: 'Solar Flare',
    ambientIntensity: 0.35,
    dirIntensity: 1.8,
    dirColor: '#f59e0b', // amber
    dirPosition: [5, 8, 3] as [number, number, number],
    pointColor: '#ef4444', // red/crimson
    pointIntensity: 1.2,
  },
  {
    name: 'Deep Abyss',
    ambientIntensity: 0.15,
    dirIntensity: 0.8,
    dirColor: '#3b82f6', // blue
    dirPosition: [-4, 5, -2] as [number, number, number],
    pointColor: '#10b981', // green
    pointIntensity: 2.0,
  },
  {
    name: 'Studio Soft',
    ambientIntensity: 0.6,
    dirIntensity: 1.2,
    dirColor: '#ffffff', // white
    dirPosition: [5, 8, 5] as [number, number, number],
    pointColor: '#38bdf8', // light blue
    pointIntensity: 0.5,
  }
];

export interface GeometricPreset {
  name: string;
  description: string;
  sdfParams: SDFParams;
  deformationParams: DeformationParams;
  isCustom?: boolean;
}

const BUILTIN_GEOMETRIC_PRESETS: GeometricPreset[] = [
  {
    name: 'Default Pilot Chassis',
    description: 'Balanced starting geometric parameters',
    sdfParams: { sphereRadius: 1.15, boxWidth: 1.0, blendSmoothness: 0.4, surfaceThreshold: 0.5 },
    deformationParams: { twist: 0.0, bend: 0.0, inflate: 0.0, noiseFreq: 0.5, noiseAmp: 0.1 },
  },
  {
    name: 'Sentinel Armor',
    description: 'Heavy, broad box expansion with smooth part welding',
    sdfParams: { sphereRadius: 1.25, boxWidth: 1.35, blendSmoothness: 0.6, surfaceThreshold: 0.5 },
    deformationParams: { twist: 0.0, bend: 0.2, inflate: 0.15, noiseFreq: 0.5, noiseAmp: 0.1 },
  },
  {
    name: 'Interceptor Shell',
    description: 'Sleek, aerodynamic form with twisted shears',
    sdfParams: { sphereRadius: 0.95, boxWidth: 0.85, blendSmoothness: 0.35, surfaceThreshold: 0.5 },
    deformationParams: { twist: 0.7, bend: -0.4, inflate: -0.05, noiseFreq: 0.5, noiseAmp: 0.1 },
  },
  {
    name: 'Vanguard Aegis',
    description: 'Maximized volume expansion with positive bend curve',
    sdfParams: { sphereRadius: 1.4, boxWidth: 1.1, blendSmoothness: 0.5, surfaceThreshold: 0.5 },
    deformationParams: { twist: 0.2, bend: 0.5, inflate: 0.25, noiseFreq: 0.5, noiseAmp: 0.1 },
  }
];

const PART_IMAGES: Record<string, string> = {
  'base-shell': '/images/part_dome_icon.jpg',
  'visor-shield': '/images/part_visor_icon.jpg',
  'oxygen-filters': '/images/part_filter_icon.jpg',
  'comms-antenna': '/images/part_antenna_icon.jpg',
  'neck-harness': '/images/part_collar_icon.jpg',
};

export default function SDFControls({
  sdfParams,
  setSdfParams,
  deformationParams,
  setDeformationParams,
  parts,
  setParts,
  lighting,
  setLighting,
  selectedPartId,
  setSelectedPartId,
  triggerPulse,
}: SDFControlsProps) {

  // Get current active selected part
  const selectedPart = parts.find((p) => p.id === selectedPartId);

  // Helper to update individual part material parameters and trigger a pulse
  const updatePartMaterial = (id: string, materialChanges: Partial<ForgePart['material']>) => {
    setParts((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              material: {
                ...p.material,
                ...materialChanges,
              },
            }
          : p
      )
    );
    // Trigger real-time pulse animation
    triggerPulse(id);
  };

  // Helper to toggle part mirror property
  const togglePartMirror = (id: string) => {
    setParts((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              mirror: !p.mirror,
            }
          : p
      )
    );
    // Trigger real-time pulse animation
    triggerPulse(id);
  };

  // Geometric Presets State & Handlers
  const [customPresets, setCustomPresets] = useState<GeometricPreset[]>(() => {
    try {
      const saved = localStorage.getItem('genesis_geometric_presets');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [newPresetName, setNewPresetName] = useState('');
  const [selectedPresetName, setSelectedPresetName] = useState('Default Pilot Chassis');
  const [showSavePresetPanel, setShowSavePresetPanel] = useState(false);
  const [presetError, setPresetError] = useState('');
  const [showPresetsDropdown, setShowPresetsDropdown] = useState(false);

  // Saved profiles state for modular parts configuration
  const [savedProfiles, setSavedProfiles] = useState<ForgeConfigProfile[]>(() => {
    return localStorageService.loadProfiles();
  });
  const [newProfileName, setNewProfileName] = useState('');
  const [showSaveProfilePanel, setShowSaveProfilePanel] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSaveProfile = () => {
    const trimmed = newProfileName.trim();
    if (!trimmed) {
      setProfileError('Profile name cannot be empty');
      return;
    }
    const isDuplicate = savedProfiles.some(
      (p) => p.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      setProfileError('A profile with this name already exists');
      return;
    }

    const updated = localStorageService.saveProfile(trimmed, parts, sdfParams, deformationParams);
    setSavedProfiles(updated);
    
    // Auto-select the newly saved profile
    const latest = updated[updated.length - 1];
    if (latest) {
      setSelectedProfileId(latest.id);
    }
    
    setNewProfileName('');
    setProfileError('');
    setShowSaveProfilePanel(false);
    
    setImportStatus({ type: 'success', message: `Profile '${trimmed}' saved.` });
    setTimeout(() => setImportStatus(null), 3500);
  };

  const handleLoadProfile = (profileId: string) => {
    const profile = savedProfiles.find((p) => p.id === profileId);
    if (profile) {
      setParts(profile.parts);
      if (profile.sdfParams) setSdfParams(profile.sdfParams);
      if (profile.deformationParams) setDeformationParams(profile.deformationParams);
      setSelectedProfileId(profileId);
      
      // Flash success status
      setImportStatus({ type: 'success', message: `Profile '${profile.name}' loaded successfully.` });
      setTimeout(() => setImportStatus(null), 3500);
    }
  };

  const handleDeleteProfile = (profileId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const profileToDelete = savedProfiles.find(p => p.id === profileId);
    const updated = localStorageService.deleteProfile(profileId);
    setSavedProfiles(updated);
    if (selectedProfileId === profileId) {
      setSelectedProfileId('');
    }
    
    if (profileToDelete) {
      setImportStatus({ type: 'success', message: `Profile '${profileToDelete.name}' deleted.` });
      setTimeout(() => setImportStatus(null), 3000);
    }
  };

  const handleExportConfig = () => {
    const activeProfile = savedProfiles.find(p => p.id === selectedProfileId);
    const configName = activeProfile ? activeProfile.name : 'Genesis-Custom-Forge';
    localStorageService.exportConfig(parts, sdfParams, deformationParams, configName);
    
    setImportStatus({ type: 'success', message: `Configuration exported successfully.` });
    setTimeout(() => setImportStatus(null), 3500);
  };

  const handleImportConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const imported = localStorageService.importConfig(content);
      if (imported) {
        setParts(imported.parts);
        if (imported.sdfParams) setSdfParams(imported.sdfParams);
        if (imported.deformationParams) setDeformationParams(imported.deformationParams);
        
        // Auto-save the imported state as a new profile or just set current state
        const importedName = imported.name || `Imported_${file.name.replace('.json', '')}`;
        const updated = localStorageService.saveProfile(importedName, imported.parts, imported.sdfParams, imported.deformationParams);
        setSavedProfiles(updated);
        
        // Set the active selected profile ID to the newly saved profile
        const newProfile = updated[updated.length - 1];
        if (newProfile) {
          setSelectedProfileId(newProfile.id);
        }

        setImportStatus({ type: 'success', message: `Imported and loaded profile: ${importedName}` });
        setTimeout(() => setImportStatus(null), 4000);
      } else {
        setImportStatus({ type: 'error', message: 'Failed to import. Invalid JSON format.' });
        setTimeout(() => setImportStatus(null), 4000);
      }
    };
    reader.readAsText(file);
    // Reset file input value
    e.target.value = '';
  };

  const handleSavePreset = () => {
    const trimmed = newPresetName.trim();
    if (!trimmed) {
      setPresetError('Preset name cannot be empty');
      return;
    }
    const isDuplicate = [...BUILTIN_GEOMETRIC_PRESETS, ...customPresets].some(
      (p) => p.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      setPresetError('A preset with this name already exists');
      return;
    }

    const newPreset: GeometricPreset = {
      name: trimmed,
      description: 'Custom forged geometry configuration',
      sdfParams: { ...sdfParams },
      deformationParams: { ...deformationParams },
      isCustom: true,
    };

    const updated = [...customPresets, newPreset];
    setCustomPresets(updated);
    try {
      localStorage.setItem('genesis_geometric_presets', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
    setSelectedPresetName(newPreset.name);
    setNewPresetName('');
    setPresetError('');
    setShowSavePresetPanel(false);
  };

  const handleDeletePreset = (nameToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customPresets.filter((p) => p.name !== nameToDelete);
    setCustomPresets(updated);
    try {
      localStorage.setItem('genesis_geometric_presets', JSON.stringify(updated));
    } catch (err) {
      console.error('Failed to update localStorage:', err);
    }
    if (selectedPresetName === nameToDelete) {
      setSelectedPresetName('Default Pilot Chassis');
      const defaultPreset = BUILTIN_GEOMETRIC_PRESETS[0];
      setSdfParams(defaultPreset.sdfParams);
      setDeformationParams(defaultPreset.deformationParams);
    }
  };

  const handleLoadPreset = (presetName: string) => {
    const preset = [...BUILTIN_GEOMETRIC_PRESETS, ...customPresets].find(
      (p) => p.name === presetName
    );
    if (preset) {
      setSdfParams(preset.sdfParams);
      setDeformationParams(preset.deformationParams);
      setSelectedPresetName(presetName);
      setShowPresetsDropdown(false);
    }
  };

  // Update a specific SDF field value
  const handleSdfChange = (key: keyof SDFParams, value: number) => {
    setSdfParams((prev) => ({ ...prev, [key]: value }));
  };

  // Reset SDF parameters to default initial starting values
  const handleResetSDF = () => {
    setSdfParams({
      sphereRadius: 1.15,
      boxWidth: 1.0,
      blendSmoothness: 0.4,
      surfaceThreshold: 0.5,
    });
  };

  // Update a specific Deformation multiplier
  const handleDeformChange = (key: keyof DeformationParams, value: number) => {
    setDeformationParams((prev) => ({ ...prev, [key]: value }));
  };

  // Reset Deformation parameters to default initial starting values
  const handleResetDeformation = () => {
    setDeformationParams({
      twist: 0.0,
      bend: 0.0,
      inflate: 0.0,
      noiseFreq: 0.5,
      noiseAmp: 0.1,
    });
  };

  // Toggle active parts of the chassis
  const togglePart = (id: string) => {
    setParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
    );
    // Trigger real-time pulse animation
    triggerPulse(id);
  };

  // Helper to update lighting params
  const handleLightingChange = (key: keyof EnvironmentLighting, value: any) => {
    setLighting((prev) => ({ ...prev, [key]: value }));
  };

  const handleDirPosChange = (axisIndex: number, value: number) => {
    setLighting((prev) => {
      const pos = [...prev.dirPosition] as [number, number, number];
      pos[axisIndex] = value;
      return { ...prev, dirPosition: pos };
    });
  };

  // Apply a visual material preset to all active parts
  const applyPreset = (preset: typeof COLOR_PRESETS[0]) => {
    setParts((prev) =>
      prev.map((part) => {
        const isVisor = part.type === 'visor';
        const isAntenna = part.type === 'antenna';
        return {
          ...part,
          material: {
            ...part.material,
            color: isVisor ? preset.base : part.type === 'neck' ? '#111827' : preset.base,
            emissive: isVisor || isAntenna ? preset.emissive : part.material.emissive,
          },
        };
      })
    );
    // Trigger real-time pulse animation on selected part
    if (selectedPartId) {
      triggerPulse(selectedPartId);
    }
  };

  return (
    <div className="flex flex-col gap-6 bg-[#0f172a]/70 backdrop-blur-md p-6 rounded-2xl border border-slate-800 h-full overflow-y-auto" id="sdf-controls-panel">
      {/* Title */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <Sliders className="w-5 h-5 text-cyan-400" />
        <h2 className="font-display font-semibold tracking-wide text-md text-slate-100 uppercase">
          Mesh Sculpting & SDF Setup
        </h2>
      </div>

      {/* Geometric Configuration Presets */}
      <div className="flex flex-col gap-3 bg-slate-950/30 p-3.5 rounded-xl border border-slate-800/80" id="geometric-presets-panel">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-mono uppercase tracking-wider">
            <FolderOpen className="w-4 h-4 text-indigo-400" />
            <span>Geometric Presets</span>
          </div>
          <button
            onClick={() => setShowSavePresetPanel(!showSavePresetPanel)}
            className="flex items-center gap-1 text-[10px] font-mono bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 hover:border-indigo-500/50 text-indigo-300 px-2 py-1 rounded-md transition-all cursor-pointer"
            id="btn-toggle-save-preset"
          >
            <Plus className="w-3 h-3" />
            <span>Save Current</span>
          </button>
        </div>

        {/* Custom Dropdown Interface */}
        <div className="relative">
          <button
            onClick={() => setShowPresetsDropdown(!showPresetsDropdown)}
            className="flex items-center justify-between w-full bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 px-3 py-2 rounded-lg text-xs font-mono text-slate-200 transition-all cursor-pointer"
            id="preset-dropdown-trigger"
          >
            <span className="truncate">{selectedPresetName}</span>
            {showPresetsDropdown ? (
              <ChevronUp className="w-4 h-4 text-slate-500 shrink-0 ml-1.5" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 ml-1.5" />
            )}
          </button>

          {/* Dropdown Options */}
          <AnimatePresence>
            {showPresetsDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={() => setShowPresetsDropdown(false)} 
                />
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                  className="absolute left-0 right-0 mt-1 bg-slate-950/95 border border-slate-800 rounded-lg shadow-xl max-h-60 overflow-y-auto z-20"
                  id="preset-dropdown-menu"
                >
                  {/* Built-in Presets Header */}
                  <div className="px-2.5 py-1 text-[9px] uppercase tracking-wider font-mono text-slate-500 bg-slate-900/40">
                    System Presets
                  </div>
                  {BUILTIN_GEOMETRIC_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => handleLoadPreset(preset.name)}
                      className={`flex flex-col items-start w-full px-3 py-2 text-left border-b border-slate-900/60 hover:bg-slate-900/80 transition-all ${
                        selectedPresetName === preset.name ? 'bg-indigo-950/30 text-indigo-400' : 'text-slate-300'
                      }`}
                      id={`btn-load-preset-${preset.name.toLowerCase().replace(/ /g, '-')}`}
                    >
                      <span className="text-xs font-mono font-medium">{preset.name}</span>
                      <span className="text-[10px] text-slate-500 font-mono truncate w-full mt-0.5">{preset.description}</span>
                    </button>
                  ))}

                  {/* Custom Presets Section */}
                  {customPresets.length > 0 && (
                    <>
                      <div className="px-2.5 py-1 text-[9px] uppercase tracking-wider font-mono text-slate-500 bg-slate-900/40">
                        Custom Forged
                      </div>
                      {customPresets.map((preset) => (
                        <div
                          key={preset.name}
                          onClick={() => handleLoadPreset(preset.name)}
                          className={`flex items-center justify-between w-full px-3 py-2 text-left border-b border-slate-900/60 hover:bg-slate-900/80 transition-all cursor-pointer ${
                            selectedPresetName === preset.name ? 'bg-indigo-950/30 text-indigo-400' : 'text-slate-300'
                          }`}
                          id={`item-custom-preset-${preset.name.toLowerCase().replace(/ /g, '-')}`}
                        >
                          <div className="flex flex-col items-start truncate mr-2">
                            <span className="text-xs font-mono font-medium truncate w-full">{preset.name}</span>
                            <span className="text-[10px] text-slate-500 font-mono truncate w-full mt-0.5">{preset.description}</span>
                          </div>
                          <button
                            onClick={(e) => handleDeletePreset(preset.name, e)}
                            className="p-1 hover:bg-rose-950/40 border border-transparent hover:border-rose-500/30 text-slate-500 hover:text-rose-400 rounded transition-all cursor-pointer"
                            title="Delete custom preset"
                            id={`btn-delete-preset-${preset.name.toLowerCase().replace(/ /g, '-')}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Selected Preset Info */}
        <div className="text-[11px] font-mono text-slate-500 px-1">
          {(() => {
            const current = [...BUILTIN_GEOMETRIC_PRESETS, ...customPresets].find(p => p.name === selectedPresetName);
            return current ? current.description : '';
          })()}
        </div>

        {/* Save Preset Panel */}
        <AnimatePresence>
          {showSavePresetPanel && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden border-t border-slate-800/60 pt-2.5 mt-1 flex flex-col gap-2"
              id="save-preset-panel"
            >
              <div className="text-[10px] uppercase tracking-wider font-mono text-slate-400">
                Save Current Parameters
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="E.g., Colossus Shell"
                  value={newPresetName}
                  onChange={(e) => {
                    setNewPresetName(e.target.value);
                    setPresetError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSavePreset();
                  }}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/80 w-full"
                  id="input-new-preset-name"
                />
                <button
                  onClick={handleSavePreset}
                  className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 text-white font-mono text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer animate-none"
                  id="btn-save-preset-confirm"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
              {presetError && (
                <span className="text-[10px] text-rose-400 font-mono" id="preset-error-msg">
                  {presetError}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Forge Configuration Profiles (Saved Parts Config) */}
      <div className="flex flex-col gap-3 bg-slate-950/30 p-3.5 rounded-xl border border-slate-800/80" id="forge-profiles-panel">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono uppercase tracking-wider">
            <Database className="w-4 h-4 text-cyan-400" />
            <span>Forge Configuration Profiles</span>
          </div>
          <button
            onClick={() => setShowSaveProfilePanel(!showSaveProfilePanel)}
            className="flex items-center gap-1 text-[10px] font-mono bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 hover:border-cyan-500/50 text-cyan-300 px-2 py-1 rounded-md transition-all cursor-pointer"
            id="btn-toggle-save-profile"
          >
            <Plus className="w-3 h-3" />
            <span>Save Profile</span>
          </button>
        </div>

        {/* Profile List / Select Dropdown */}
        <div className="relative">
          <div className="flex gap-1.5">
            <select
              value={selectedProfileId}
              onChange={(e) => handleLoadProfile(e.target.value)}
              className="flex-1 bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 px-2.5 py-1.5 rounded-lg text-xs font-mono text-slate-200 transition-all focus:outline-none focus:border-cyan-500 cursor-pointer"
              id="profile-select-dropdown"
            >
              <option value="" className="text-slate-500">-- Select Config Profile --</option>
              {savedProfiles.map((p) => (
                <option key={p.id} value={p.id} className="bg-slate-950 text-slate-200">
                  {p.name} ({new Date(p.timestamp).toLocaleDateString()})
                </option>
              ))}
            </select>

            {selectedProfileId && (
              <button
                onClick={(e) => handleDeleteProfile(selectedProfileId, e)}
                className="px-2.5 bg-slate-950 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-500/30 text-slate-500 hover:text-rose-400 rounded-lg transition-all cursor-pointer"
                title="Delete current configuration profile"
                id="btn-delete-profile"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Save Profile Panel */}
        <AnimatePresence>
          {showSaveProfilePanel && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden border-t border-slate-800/60 pt-2.5 mt-1 flex flex-col gap-2"
              id="save-profile-panel"
            >
              <div className="text-[10px] uppercase tracking-wider font-mono text-slate-400">
                Save Current Config
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="E.g., Vanguard Heavy Setup"
                  value={newProfileName}
                  onChange={(e) => {
                    setNewProfileName(e.target.value);
                    setProfileError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveProfile();
                  }}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/80 w-full"
                  id="input-new-profile-name"
                />
                <button
                  onClick={handleSaveProfile}
                  className="flex items-center gap-1 bg-cyan-600 hover:bg-cyan-500 border border-cyan-500 text-slate-950 font-mono font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer animate-none"
                  id="btn-save-profile-confirm"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
              {profileError && (
                <span className="text-[10px] text-rose-400 font-mono" id="profile-error-msg">
                  {profileError}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Portability Controls: Export Config / Import Config */}
        <div className="grid grid-cols-2 gap-2 mt-1">
          {/* Export Button */}
          <button
            onClick={handleExportConfig}
            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-cyan-950/20 border border-slate-800 hover:border-cyan-500/30 text-slate-300 hover:text-cyan-400 text-xs font-mono rounded-lg transition-all cursor-pointer"
            id="btn-export-config"
            title="Download the current Forge configuration (Parts + Geometry) as a JSON file"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export Config</span>
          </button>

          {/* Import Button */}
          <label
            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-indigo-950/20 border border-slate-800 hover:border-indigo-500/30 text-slate-300 hover:text-indigo-400 text-xs font-mono rounded-lg transition-all cursor-pointer"
            id="btn-import-config-label"
            title="Upload an exported Forge configuration JSON file"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-400" />
            <span>Import Config</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportConfig}
              className="hidden"
              id="file-import-config"
            />
          </label>
        </div>

        {/* Import Status Alert Banner */}
        <AnimatePresence>
          {importStatus && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              className={`p-2 rounded-lg border text-[10px] font-mono flex items-center gap-1.5 ${
                importStatus.type === 'success'
                  ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-950/30 border-rose-500/30 text-rose-400'
              }`}
              id="import-status-banner"
            >
              {importStatus.type === 'success' ? (
                <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
              )}
              <span className="truncate">{importStatus.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Signed Distance Fields Settings */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between w-full border-b border-slate-900 pb-1.5">
          <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono uppercase tracking-wider">
            <Settings2 className="w-4 h-4" />
            <span>SDF Fields (Sparcubes)</span>
          </div>
          <button
            onClick={handleResetSDF}
            className="flex items-center gap-1 text-[10px] font-mono bg-slate-950 hover:bg-slate-905 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-cyan-400 px-2 py-1 rounded transition-all cursor-pointer"
            title="Reset SDF parameters to default"
            id="btn-reset-sdf"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Defaults</span>
          </button>
        </div>

        <div className="flex flex-col gap-3.5">
          {/* Sphere Radius */}
          <SliderWithMathTooltip
            label="Sphere Radius (Dome Height)"
            value={sdfParams.sphereRadius}
            min={0.7}
            max={1.5}
            step={0.05}
            onChange={(val) => handleSdfChange('sphereRadius', val)}
            paramKey="sphereRadius"
            accentColor="cyan"
            id="input-sdf-sphere-radius"
          />

          {/* Box Width */}
          <SliderWithMathTooltip
            label="Box Width (Lateral Expansion)"
            value={sdfParams.boxWidth}
            min={0.7}
            max={1.5}
            step={0.05}
            onChange={(val) => handleSdfChange('boxWidth', val)}
            paramKey="boxWidth"
            accentColor="cyan"
            id="input-sdf-box-width"
          />

          {/* Blend Smoothness */}
          <SliderWithMathTooltip
            label="Blend Smoothness (Part Welding)"
            value={sdfParams.blendSmoothness}
            min={0.1}
            max={0.8}
            step={0.05}
            onChange={(val) => handleSdfChange('blendSmoothness', val)}
            paramKey="blendSmoothness"
            accentColor="cyan"
            id="input-sdf-blend-smoothness"
          />
        </div>
      </div>

      {/* Vector Deformation Parameters */}
      <div className="flex flex-col gap-4 border-t border-slate-800/80 pt-4">
        <div className="flex items-center justify-between w-full border-b border-slate-900 pb-1.5">
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-mono uppercase tracking-wider">
            <Layers className="w-4 h-4" />
            <span>Deformation Vector Fields</span>
          </div>
          <button
            onClick={handleResetDeformation}
            className="flex items-center gap-1 text-[10px] font-mono bg-slate-950 hover:bg-slate-905 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-amber-400 px-2 py-1 rounded transition-all cursor-pointer"
            title="Reset deformation parameters to default"
            id="btn-reset-deformation"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Defaults</span>
          </button>
        </div>

        <div className="flex flex-col gap-3.5">
          {/* Twist */}
          <SliderWithMathTooltip
            label="Field Twist (Rotation Shear)"
            value={deformationParams.twist}
            min={0.0}
            max={1.5}
            step={0.1}
            onChange={(val) => handleDeformChange('twist', val)}
            paramKey="twist"
            accentColor="amber"
            id="input-deform-twist"
          />

          {/* Bend */}
          <SliderWithMathTooltip
            label="Aerodynamic Bend (Parabolic Curve)"
            value={deformationParams.bend}
            min={-1.0}
            max={1.0}
            step={0.1}
            onChange={(val) => handleDeformChange('bend', val)}
            paramKey="bend"
            accentColor="amber"
            id="input-deform-bend"
          />

          {/* Inflate */}
          <SliderWithMathTooltip
            label="Volume Inflation (Expansion)"
            value={deformationParams.inflate}
            min={-0.2}
            max={0.4}
            step={0.05}
            onChange={(val) => handleDeformChange('inflate', val)}
            paramKey="inflate"
            accentColor="amber"
            id="input-deform-inflate"
          />
        </div>
      </div>

      {/* Assembly Modular Parts */}
      <div className="flex flex-col gap-4 border-t border-slate-800/80 pt-4" id="assembly-modular-parts-section">
        <div className="flex items-center gap-1.5 text-xs text-rose-400 font-mono uppercase tracking-wider">
          <Shield className="w-4 h-4 text-rose-400" />
          <span>Assembly Modular Layers</span>
        </div>

        <div className="grid grid-cols-1 gap-2.5" id="assembly-modular-layers-grid">
          {parts.map((part) => {
            const imgSrc = PART_IMAGES[part.id] || '/images/suit_forge_reference.png';
            const isSelected = selectedPartId === part.id;
            return (
              <button
                key={part.id}
                onClick={() => setSelectedPartId(part.id)}
                className={`flex items-stretch gap-3 p-2 rounded-xl border text-xs font-mono text-left transition-all duration-300 group cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.15)] text-slate-100'
                    : part.active
                    ? 'bg-slate-900/40 border-slate-800 text-slate-300 hover:border-slate-700'
                    : 'bg-slate-950/20 border-slate-900/60 text-slate-500 hover:border-slate-800/80 hover:text-slate-400'
                }`}
                id={`select-part-${part.id}`}
              >
                {/* Part High-Tech Image Visual Thumbnail */}
                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-800/80 shrink-0 bg-slate-950">
                  <img
                    src={imgSrc}
                    alt={part.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 ${
                      part.active ? 'opacity-90 contrast-110 saturate-110' : 'opacity-25 grayscale'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 to-transparent" />
                  
                  {/* Status Indicator Dot */}
                  <div className="absolute top-1 left-1">
                    <span className="relative flex h-2 w-2">
                      {part.active && (
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                      )}
                      <span className={`relative inline-flex rounded-full h-2 w-2 ${part.active ? 'bg-cyan-500' : 'bg-slate-700'}`}></span>
                    </span>
                  </div>
                </div>

                {/* Part Description / Details */}
                <div className="flex flex-col justify-center min-w-0 flex-1 py-0.5">
                  <div className={`text-[11.5px] font-bold tracking-tight truncate transition-colors duration-200 ${part.active ? 'text-slate-200 group-hover:text-cyan-400' : 'text-slate-500 group-hover:text-slate-400'} ${isSelected ? 'text-cyan-400' : ''}`}>
                    {part.name}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded border leading-none font-bold uppercase ${
                      part.active 
                        ? 'border-cyan-500/20 text-cyan-400 bg-cyan-950/20' 
                        : 'border-slate-800/60 text-slate-600 bg-slate-950/10'
                    }`}>
                      {part.type}
                    </span>
                    {part.mirror && (
                      <span className="text-[9px] px-1 py-0.5 rounded border border-indigo-500/20 text-indigo-400 bg-indigo-950/20 leading-none font-bold uppercase flex items-center gap-0.5">
                        <FlipHorizontal className="w-2.5 h-2.5" />
                        <span>Symmetric</span>
                      </span>
                    )}
                    <span className="text-[9px] text-slate-500 font-medium tracking-wider">
                      {part.active ? 'ONLINE' : 'OFFLINE'}
                    </span>
                  </div>
                </div>

                {/* Eye toggle indicator */}
                <div className="flex items-center justify-center pr-1.5 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent select click from firing
                      togglePart(part.id);
                    }}
                    className={`p-1.5 rounded-lg border transition-all duration-200 hover:scale-110 cursor-pointer ${
                      part.active 
                        ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.1)]' 
                        : 'bg-slate-950/40 border-slate-900/60 text-slate-700 hover:text-slate-500 hover:border-slate-800/80'
                    }`}
                    id={`eye-toggle-${part.id}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Layer Material Customizer / Forge Panel */}
        {selectedPart && (
          <div className="flex flex-col gap-3 bg-slate-950/40 p-3.5 rounded-xl border border-cyan-500/20 mt-1" id="selected-part-material-panel">
            <div className="flex items-center justify-between border-b border-slate-900 pb-1.5">
              <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono uppercase tracking-wider">
                <Settings2 className="w-4 h-4 text-cyan-400" />
                <span>Material Forge: {selectedPart.name}</span>
              </div>
              <span className={`text-[9px] px-1.5 py-0.5 rounded border leading-none font-bold uppercase ${
                selectedPart.active 
                  ? 'border-cyan-500/20 text-cyan-400 bg-cyan-950/20' 
                  : 'border-slate-800/60 text-slate-600 bg-slate-950/10'
              }`}>
                {selectedPart.active ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {/* Base Color Picker */}
              <div className="flex items-center justify-between bg-slate-950/60 p-2 rounded-lg border border-slate-900">
                <span className="text-[11px] text-slate-400 font-mono">Base Color</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={selectedPart.material.color}
                    onChange={(e) => updatePartMaterial(selectedPart.id, { color: e.target.value })}
                    className="w-5 h-5 bg-transparent border-0 cursor-pointer rounded shrink-0 p-0"
                    id={`color-picker-${selectedPart.id}`}
                  />
                  <span className="text-slate-300 font-mono text-[10px] uppercase">{selectedPart.material.color}</span>
                </div>
              </div>

              {/* Emissive Color Picker */}
              <div className="flex items-center justify-between bg-slate-950/60 p-2 rounded-lg border border-slate-900">
                <span className="text-[11px] text-slate-400 font-mono">Emissive Glow Color</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={selectedPart.material.emissive || '#000000'}
                    onChange={(e) => updatePartMaterial(selectedPart.id, { emissive: e.target.value })}
                    className="w-5 h-5 bg-transparent border-0 cursor-pointer rounded shrink-0 p-0"
                    id={`emissive-picker-${selectedPart.id}`}
                  />
                  <span className="text-slate-300 font-mono text-[10px] uppercase">{selectedPart.material.emissive || '#000000'}</span>
                </div>
              </div>

              {/* Emissive Intensity Slider */}
              <div className="flex flex-col gap-1.5 bg-slate-950/60 p-2.5 rounded-lg border border-slate-900">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-slate-400">Emissive Intensity</span>
                  <span className="text-cyan-400 font-bold">{(selectedPart.material.emissiveIntensity || 0).toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                  value={selectedPart.material.emissiveIntensity || 0}
                  onChange={(e) => updatePartMaterial(selectedPart.id, { emissiveIntensity: parseFloat(e.target.value) })}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  id={`emissive-intensity-slider-${selectedPart.id}`}
                />
              </div>

              {/* Mirror Geometry Toggle */}
              <div className="flex items-center justify-between bg-slate-950/60 p-2.5 rounded-lg border border-slate-900" id={`mirror-geometry-container-${selectedPart.id}`}>
                <div className="flex flex-col">
                  <span className="text-[11px] text-slate-300 font-mono font-semibold flex items-center gap-1">
                    <FlipHorizontal className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Mirror Geometry</span>
                  </span>
                  <span className="text-[9px] text-slate-500 font-mono">Auto-duplicate and mirror symmetrically across X-axis</span>
                </div>
                <button
                  onClick={() => togglePartMirror(selectedPart.id)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    selectedPart.mirror ? 'bg-cyan-500' : 'bg-slate-850 border-slate-800'
                  }`}
                  id={`mirror-toggle-${selectedPart.id}`}
                  title="Enable lateral mirror symmetry across the X-axis for this part"
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow ring-0 transition duration-200 ease-in-out ${
                      selectedPart.mirror ? 'translate-x-5 bg-slate-950' : 'translate-x-0 bg-slate-400'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Aesthetic Preset Materials */}
      <div className="flex flex-col gap-4 border-t border-slate-800/80 pt-4">
        <div className="text-xs text-slate-400 font-mono uppercase tracking-wider">
          Material Presets
        </div>
        <div className="flex flex-wrap gap-2">
          {COLOR_PRESETS.map((preset) => (
            <button
              key={preset.name}
              onClick={() => applyPreset(preset)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-[11px] font-mono transition-all text-slate-300"
              id={`preset-${preset.name.toLowerCase().replace(' ', '-')}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full block border border-white/10"
                style={{ backgroundColor: preset.base }}
              />
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Environment Lighting Panel */}
      <div className="flex flex-col gap-4 border-t border-slate-800/80 pt-4" id="environment-lighting-panel">
        <div className="flex items-center gap-1.5 text-xs text-amber-400 font-mono uppercase tracking-wider">
          <Sun className="w-4 h-4 text-amber-400" />
          <span>Environment Lighting</span>
        </div>

        {/* Quick Lighting Presets */}
        <div className="grid grid-cols-2 gap-1.5">
          {LIGHTING_PRESETS.map((preset) => {
            const isActive = lighting.ambientIntensity === preset.ambientIntensity && lighting.dirColor === preset.dirColor;
            return (
              <button
                key={preset.name}
                onClick={() => setLighting(preset)}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[10px] font-mono transition-all justify-start ${
                  isActive
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-400 font-semibold'
                    : 'bg-slate-900/40 border-slate-800/60 text-slate-400 hover:text-slate-300 hover:bg-slate-900'
                }`}
                id={`preset-light-${preset.name.toLowerCase().replace(' ', '-')}`}
              >
                <Sparkles className={`w-3 h-3 shrink-0 ${isActive ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`} />
                <span className="truncate">{preset.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3">
          {/* Ambient intensity slider */}
          <div className="flex flex-col gap-1.5 bg-slate-950/40 p-3 rounded-xl border border-slate-900">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">Ambient Light Intensity</span>
              <span className="text-slate-300 font-bold tracking-wider">{lighting.ambientIntensity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.05"
              max="2.0"
              step="0.05"
              value={lighting.ambientIntensity}
              onChange={(e) => handleLightingChange('ambientIntensity', parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-slate-400"
              id="light-ambient-intensity"
            />
          </div>

          {/* Directional light intensity slider */}
          <div className="flex flex-col gap-1.5 bg-slate-950/40 p-3 rounded-xl border border-slate-900">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">Directional Light Intensity</span>
              <span className="text-cyan-400 font-bold tracking-wider">{lighting.dirIntensity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="4.0"
              step="0.1"
              value={lighting.dirIntensity}
              onChange={(e) => handleLightingChange('dirIntensity', parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              id="light-dir-intensity"
            />
          </div>

          {/* Point light intensity slider */}
          <div className="flex flex-col gap-1.5 bg-slate-950/40 p-3 rounded-xl border border-slate-900">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">Point Light Accent</span>
              <span className="text-rose-400 font-bold tracking-wider">{lighting.pointIntensity.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="4.0"
              step="0.1"
              value={lighting.pointIntensity}
              onChange={(e) => handleLightingChange('pointIntensity', parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
              id="light-point-intensity"
            />
          </div>

          {/* Light Colors setup */}
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            {/* Key light color picker preset buttons */}
            <div className="flex flex-col gap-1.5 bg-slate-950/40 p-2.5 rounded-xl border border-slate-900">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Key Color</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={lighting.dirColor}
                  onChange={(e) => handleLightingChange('dirColor', e.target.value)}
                  className="w-5 h-5 bg-transparent border-0 cursor-pointer rounded shrink-0 p-0"
                  id="light-dir-color-picker"
                />
                <span className="text-slate-300 font-bold text-[10px] uppercase tracking-wider">{lighting.dirColor}</span>
              </div>
            </div>

            {/* Accent light color picker preset buttons */}
            <div className="flex flex-col gap-1.5 bg-slate-950/40 p-2.5 rounded-xl border border-slate-900">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Accent Color</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={lighting.pointColor}
                  onChange={(e) => handleLightingChange('pointColor', e.target.value)}
                  className="w-5 h-5 bg-transparent border-0 cursor-pointer rounded shrink-0 p-0"
                  id="light-point-color-picker"
                />
                <span className="text-slate-300 font-bold text-[10px] uppercase tracking-wider">{lighting.pointColor}</span>
              </div>
            </div>
          </div>

          {/* Light Position directions */}
          <div className="flex flex-col gap-1.5 bg-slate-950/40 p-3 rounded-xl border border-slate-900">
            <span className="text-xs font-mono text-slate-400">Key Position Vector (X, Y, Z)</span>
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-[9px] text-slate-500 font-mono text-center">X: {lighting.dirPosition[0].toFixed(1)}</span>
                <input
                  type="range"
                  min="-10.0"
                  max="10.0"
                  step="0.5"
                  value={lighting.dirPosition[0]}
                  onChange={(e) => handleDirPosChange(0, parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-cyan-500"
                  id="light-pos-x"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[9px] text-slate-500 font-mono text-center">Y: {lighting.dirPosition[1].toFixed(1)}</span>
                <input
                  type="range"
                  min="-10.0"
                  max="10.0"
                  step="0.5"
                  value={lighting.dirPosition[1]}
                  onChange={(e) => handleDirPosChange(1, parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-cyan-500"
                  id="light-pos-y"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[9px] text-slate-500 font-mono text-center">Z: {lighting.dirPosition[2].toFixed(1)}</span>
                <input
                  type="range"
                  min="-10.0"
                  max="10.0"
                  step="0.5"
                  value={lighting.dirPosition[2]}
                  onChange={(e) => handleDirPosChange(2, parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-cyan-500"
                  id="light-pos-z"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
