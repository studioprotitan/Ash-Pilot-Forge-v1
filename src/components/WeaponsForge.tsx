import React, { useState, Suspense, useRef, useEffect } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF, Stage } from "@react-three/drei";
import {
  ShieldAlert,
  Sliders,
  Cpu,
  Layers,
  Sparkles,
  Zap,
  Flame,
  Gauge,
  CheckCircle,
  AlertTriangle,
  Crosshair,
  Eye,
  EyeOff,
  RefreshCw
} from "lucide-react";

interface WeaponsForgeProps {
  onAddLog: (msg: string, type?: 'info' | 'success' | 'warn' | 'error') => void;
}

// Error Boundary to handle corrupt GLB files or loading errors
class ModelErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.warn("GLB Weapon Model load failed, rendering procedural carbine fallback:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface ModelProps {
  explodedFactor: number;
  customColor: string;
  customMetalness: number;
  customRoughness: number;
  customEmissiveIntensity: number;
  customEmissiveColor: string;
  isFiring: boolean;
  showStock: boolean;
  showBarrel: boolean;
  showOptic: boolean;
  showRails: boolean;
  showReceiver: boolean;
}

// Resilient GLTF Model Loader that falls back to procedurally rendered futuristic carbine parts
function GltfWeaponModel({
  explodedFactor,
  customColor,
  customMetalness,
  customRoughness,
  customEmissiveIntensity,
  customEmissiveColor,
  isFiring,
  showStock,
  showBarrel,
  showOptic,
  showRails,
  showReceiver
}: ModelProps) {
  const { scene } = useGLTF("/models/mnemonic-carbine.glb");
  const originalPositions = useRef<Map<string, THREE.Vector3>>(new Map());

  useEffect(() => {
    scene.traverse((child: any) => {
      if (child.isMesh) {
        if (!originalPositions.current.has(child.uuid)) {
          originalPositions.current.set(child.uuid, child.position.clone());
        }
      }
    });
  }, [scene]);

  useEffect(() => {
    scene.traverse((child: any) => {
      if (child.isMesh) {
        const originalPos = originalPositions.current.get(child.uuid);
        if (originalPos) {
          const name = child.name || "";
          const match = name.match(/\d+/);
          const index = match ? parseInt(match[0], 10) : 0;
          
          let dir = new THREE.Vector3();
          
          if (index % 3 === 0) {
            dir.set(0, 0, (index % 2 === 0 ? 1 : -1) * 0.9);
          } else if (index % 3 === 1) {
            dir.set(0, (index % 2 === 0 ? 1 : -1) * 0.7, 0);
          } else {
            dir.set((index % 2 === 0 ? 1 : -1) * 0.6, 0, 0);
          }

          const len = originalPos.length();
          if (len > 0.05) {
            const radialDir = originalPos.clone().normalize();
            dir.addScaledVector(radialDir, 0.4);
          }

          child.position.copy(originalPos).addScaledVector(dir, explodedFactor);
        }
      }
    });
  }, [scene, explodedFactor]);

  // Handle live materials and part visibilities
  useEffect(() => {
    scene.traverse((child: any) => {
      if (child.isMesh) {
        if (!child.userData.originalMaterial) {
          child.userData.originalMaterial = child.material;
          child.material = child.material.clone();
        }

        const name = child.name || "";
        const match = name.match(/\d+/);
        const index = match ? parseInt(match[0], 10) : 0;

        // Apply customization parameters
        child.material.color.set(customColor);
        child.material.metalness = customMetalness;
        child.material.roughness = customRoughness;

        if (child.material.emissive) {
          child.material.emissive.set(customEmissiveColor);
          child.material.emissiveIntensity = isFiring ? customEmissiveIntensity * 3.5 : customEmissiveIntensity;
        }

        // Segment parts based on index modulo to distribute nicely over GLTF components
        if (index % 5 === 0) {
          child.visible = showStock;
        } else if (index % 5 === 1) {
          child.visible = showBarrel;
        } else if (index % 5 === 2) {
          child.visible = showOptic;
        } else if (index % 5 === 3) {
          child.visible = showRails;
        } else {
          child.visible = showReceiver;
        }
      }
    });
  }, [
    scene,
    customColor,
    customMetalness,
    customRoughness,
    customEmissiveIntensity,
    customEmissiveColor,
    isFiring,
    showStock,
    showBarrel,
    showOptic,
    showRails,
    showReceiver
  ]);

  return (
    <group>
      <primitive object={scene} scale={1.8} position={[0, -0.4, 0]} />
      {/* Real-time 3D Laser Beam Ballistics Blast Overlay */}
      {isFiring && (
        <group position={[1.4, -0.15, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 18, 8]} />
            <meshBasicMaterial color={customEmissiveColor} transparent opacity={0.9} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 18, 8]} />
            <meshBasicMaterial color={customEmissiveColor} transparent opacity={0.3} />
          </mesh>
          <mesh position={[-9, 0, 0]}>
            <sphereGeometry args={[0.35, 16, 16]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
          </mesh>
          <pointLight position={[-9, 0, 0]} color={customEmissiveColor} intensity={6.0} distance={15} />
        </group>
      )}
    </group>
  );
}

function ProceduralCarbine({
  fallbackText,
  explodedFactor,
  customColor,
  customMetalness,
  customRoughness,
  customEmissiveIntensity,
  customEmissiveColor,
  isFiring,
  showStock,
  showBarrel,
  showOptic,
  showRails,
  showReceiver
}: ModelProps & { fallbackText: string }) {
  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      {/* Heavy Carbine Receiver Body */}
      {showReceiver && (
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.4, 0.3]} />
          <meshStandardMaterial color={customColor} metalness={customMetalness} roughness={customRoughness} />
        </mesh>
      )}
      
      {/* Tactical Stock */}
      {showStock && (
        <mesh position={[-1.4 - explodedFactor * 0.8, -0.2, 0]} castShadow>
          <boxGeometry args={[0.6, 0.6, 0.22]} />
          <meshStandardMaterial color={customColor} metalness={customMetalness} roughness={customRoughness} />
        </mesh>
      )}

      {/* Laser Barrel Shroud */}
      {showBarrel && (
        <mesh position={[1.4 + explodedFactor * 0.9, 0.05, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 1.2, 16]} />
          <meshStandardMaterial color={customColor} metalness={customMetalness} roughness={customRoughness} />
        </mesh>
      )}

      {/* Futuristic Under-barrel Charge Rails */}
      {showRails && (
        <mesh position={[1.0 + explodedFactor * 0.4, -0.15 - explodedFactor * 0.5, 0]} castShadow>
          <boxGeometry args={[1.0, 0.1, 0.18]} />
          <meshStandardMaterial 
            color={customEmissiveColor} 
            emissive={customEmissiveColor} 
            emissiveIntensity={isFiring ? customEmissiveIntensity * 4.0 : customEmissiveIntensity} 
          />
        </mesh>
      )}

      {/* Holographic Sighting Optic */}
      {showOptic && (
        <mesh position={[0.2, 0.3 + explodedFactor * 0.6, 0]} castShadow>
          <boxGeometry args={[0.5, 0.25, 0.2]} />
          <meshStandardMaterial color={customColor} metalness={customMetalness} roughness={customRoughness} />
        </mesh>
      )}

      {showOptic && (
        <mesh position={[0.25, 0.3 + explodedFactor * 0.6, 0]}>
          <boxGeometry args={[0.01, 0.15, 0.15]} />
          <meshStandardMaterial 
            color={customEmissiveColor} 
            emissive={customEmissiveColor} 
            emissiveIntensity={isFiring ? customEmissiveIntensity * 4.5 : customEmissiveIntensity * 1.5} 
          />
        </mesh>
      )}

      {/* 3D Ballistic Simulation Laser beam overlay when firing */}
      {isFiring && (
        <group position={[2.1 + explodedFactor * 0.9, 0.05, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.07, 0.07, 18, 8]} />
            <meshBasicMaterial color={customEmissiveColor} transparent opacity={0.9} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 18, 8]} />
            <meshBasicMaterial color={customEmissiveColor} transparent opacity={0.3} />
          </mesh>
          <pointLight position={[0, 0, 0]} color={customEmissiveColor} intensity={6.0} distance={15} />
        </group>
      )}
    </group>
  );
}

export const WeaponsForge: React.FC<WeaponsForgeProps> = ({ onAddLog }) => {
  const [selectedMaterial, setSelectedMaterial] = useState("MAT_Obsidian");
  const [selectedTexture, setSelectedTexture] = useState("TEX_ArcScarring");
  const [muzzleCharge, setMuzzleCharge] = useState(78);
  const [firingHeat, setFiringHeat] = useState(32);
  const [simulationSpeed, setSimulationSpeed] = useState(1.0);
  const [atmospherePreset, setAtmospherePreset] = useState("volcanic_embers");
  const [explodedFactor, setExplodedFactor] = useState(0.0);
  const [isCompilingReel, setIsCompilingReel] = useState(false);
  const [compiledReelPrompt, setCompiledReelPrompt] = useState("");

  // Adaptive custom fine-tuning materials editor states
  const [customColor, setCustomColor] = useState("#0a0c10");
  const [customMetalness, setCustomMetalness] = useState(0.95);
  const [customRoughness, setCustomRoughness] = useState(0.12);
  const [customEmissiveColor, setCustomEmissiveColor] = useState("#fbbf24"); // Amber
  const [customEmissiveIntensity, setCustomEmissiveIntensity] = useState(1.2);

  // Ballistics test-fire simulation mode
  const [isFiring, setIsFiring] = useState(false);

  // Exploded View part visibility filters
  const [showReceiver, setShowReceiver] = useState(true);
  const [showStock, setShowStock] = useState(true);
  const [showBarrel, setShowBarrel] = useState(true);
  const [showRails, setShowRails] = useState(true);
  const [showOptic, setShowOptic] = useState(true);

  // Listen to preset material changes to sync custom values instantly
  useEffect(() => {
    switch (selectedMaterial) {
      case "MAT_Obsidian":
        setCustomColor("#0a0c10");
        setCustomMetalness(0.95);
        setCustomRoughness(0.12);
        setCustomEmissiveColor("#fbbf24");
        setCustomEmissiveIntensity(1.2);
        break;
      case "MAT_LuminescentDamascus":
        setCustomColor("#311042");
        setCustomMetalness(0.8);
        setCustomRoughness(0.25);
        setCustomEmissiveColor("#d946ef");
        setCustomEmissiveIntensity(1.8);
        break;
      case "MAT_TacticalCeramic":
        setCustomColor("#1f2937");
        setCustomMetalness(0.35);
        setCustomRoughness(0.6);
        setCustomEmissiveColor("#06b6d4");
        setCustomEmissiveIntensity(0.95);
        break;
      case "MAT_BismuthAlloy":
        setCustomColor("#1e3a5f");
        setCustomMetalness(0.9);
        setCustomRoughness(0.18);
        setCustomEmissiveColor("#3b82f6");
        setCustomEmissiveIntensity(1.5);
        break;
    }
  }, [selectedMaterial]);

  // Auto cooling and recharge cycle for ballistic simulation
  useEffect(() => {
    if (isFiring) {
      onAddLog("🔥 BALLISTICS RADAR: Sparking modular discharge beam!", "warn");

      const interval = setInterval(() => {
        setFiringHeat((prev) => {
          const next = prev - 12;
          return next < 32 ? 32 : next;
        });
        setMuzzleCharge((prev) => {
          const next = prev + 6;
          return next > 78 ? 78 : next;
        });
      }, 150);

      const timeout = setTimeout(() => {
        setIsFiring(false);
        clearInterval(interval);
        onAddLog("🔋 Ballistics recharge cycle finished. Systems thermal stable.", "success");
      }, 2000);

      return () => {
        clearInterval(interval);
        clearTimeout(timeout);
      };
    }
  }, [isFiring]);

  // Handle manual firing simulation trigger
  const triggerTestFire = () => {
    if (isFiring) return;
    setIsFiring(true);
    setFiringHeat(245); // Core overheat thermal spike!
    setMuzzleCharge(12); // Drain co-axial capacitor energy!
    onAddLog("📡 SYSTEM TRIGGER: Ballistic test packet discharging...", "info");
  };

  const handleForgeReel = async () => {
    setIsCompilingReel(true);
    onAddLog("Starting Forge Golem Armament cinematic compiler...", "warn");
    await new Promise((r) => setTimeout(r, 2000));

    const prompt = `A professional high-fidelity cinematic tracking of the WGE-900 Heavy Carbine. Constructed with dark tactical custom color ${customColor}, metalness ${customMetalness}, roughness ${customRoughness}. Detailed ${selectedTexture} finish. Environment preset: ${atmospherePreset.toUpperCase()} with active plasma turbulence, muzzle charge energy flowing at ${muzzleCharge}%, volumetric fog layers, photorealistic Unreal Engine 5.4 rendering, wide 16:9 cinematic format.`;
    
    setCompiledReelPrompt(prompt);
    setIsCompilingReel(false);
    onAddLog("Weapons division blueprint reel compiled successfully!", "success");
  };

  return (
    <div className="space-y-6">
      
      {/* Section Header */}
      <div className="border-b border-slate-800/60 pb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-mono font-bold tracking-wider text-slate-100 flex items-center gap-1.5 uppercase">
            <Zap className="w-4 h-4 text-amber-500 animate-pulse" />
            Forge Net Heavy Armaments division
          </h2>
          <p className="text-[11px] text-slate-400 font-sans mt-0.5">
            Assembly workshop for pilot tactical sidearms, structural Golem components, and active material simulations.
          </p>
        </div>
        <span className="text-[9px] font-mono border border-amber-500/20 px-2 py-0.5 rounded bg-amber-500/5 text-amber-400 uppercase tracking-widest font-bold">
          CARBINE SECURE
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left 7 Cols: Interactive 3D Model and Diagnostics */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-[#040811] border border-slate-800/80 rounded-xl overflow-hidden relative shadow-lg h-[460px] flex flex-col justify-between">
            
            {/* Viewport Header overlay */}
            <div className="p-3 bg-slate-950/80 border-b border-slate-900 flex justify-between items-center z-10 font-mono text-[10px]">
              <span className="text-slate-300 uppercase tracking-wider flex items-center gap-1.5 font-bold">
                <span className={`w-2 h-2 rounded-full ${isFiring ? "bg-rose-500 animate-ping" : "bg-amber-500 animate-pulse"}`} />
                Carbine Chassis: WGE-900 Pulse Carbine
              </span>
              <span className="text-slate-500">FORMAT: UNIFIED .GLB MESH</span>
            </div>

            {/* Canvas Port */}
            <div className="flex-1 w-full bg-dot-grid relative">
              <Canvas shadows camera={{ position: [0, 0, 4.2], fov: 45 }}>
                <ambientLight intensity={0.2} />
                <pointLight position={[5, 5, 5]} intensity={1.5} castShadow />
                <pointLight position={[-5, -5, -5]} intensity={0.5} />
                <directionalLight position={[0, 4, 2]} intensity={1.2} />
                
                <ModelErrorBoundary fallback={
                  <ProceduralCarbine 
                    fallbackText="Holographic weapon backup active..." 
                    explodedFactor={explodedFactor}
                    customColor={customColor}
                    customMetalness={customMetalness}
                    customRoughness={customRoughness}
                    customEmissiveIntensity={customEmissiveIntensity}
                    customEmissiveColor={customEmissiveColor}
                    isFiring={isFiring}
                    showStock={showStock}
                    showBarrel={showBarrel}
                    showOptic={showOptic}
                    showRails={showRails}
                    showReceiver={showReceiver}
                  />
                }>
                  <Suspense fallback={null}>
                    <Stage intensity={0.4} environment="city" adjustCamera={false}>
                      <GltfWeaponModel 
                        explodedFactor={explodedFactor}
                        customColor={customColor}
                        customMetalness={customMetalness}
                        customRoughness={customRoughness}
                        customEmissiveIntensity={customEmissiveIntensity}
                        customEmissiveColor={customEmissiveColor}
                        isFiring={isFiring}
                        showStock={showStock}
                        showBarrel={showBarrel}
                        showOptic={showOptic}
                        showRails={showRails}
                        showReceiver={showReceiver}
                      />
                    </Stage>
                  </Suspense>
                </ModelErrorBoundary>
                <OrbitControls enableZoom={true} maxPolarAngle={Math.PI / 2} minDistance={1.8} maxDistance={6} />
              </Canvas>

              {/* Dynamic Firing Pulse Overlay */}
              {isFiring && (
                <div className="absolute inset-0 bg-rose-500/5 pointer-events-none animate-pulse border border-rose-500/20 rounded-xl" />
              )}

              {/* Bottom viewport overlay status */}
              <div className="absolute bottom-4 left-4 p-2.5 bg-slate-950/95 border border-slate-800 rounded font-mono text-[9px] text-slate-400 space-y-1 z-10 shadow-lg">
                <div>MATERIAL_ID: <span className="text-amber-400 font-bold">{selectedMaterial}</span></div>
                <div>SURFACE_FINISH: <span className="text-slate-300">{selectedTexture}</span></div>
                <div>SURFACE_TINT: <span className="text-cyan-400 uppercase font-mono">{customColor}</span></div>
                <div>LATTICE_CONVERGENCE: <span className="text-emerald-400">99.8%</span></div>
              </div>

              {/* Instant Ballistic Action Hud Button */}
              <div className="absolute bottom-4 right-4 z-10">
                <button
                  onClick={triggerTestFire}
                  disabled={isFiring}
                  className={`px-4 py-2 font-mono text-[10px] font-bold rounded shadow-lg border transition-all uppercase flex items-center gap-1.5 ${
                    isFiring
                      ? "bg-rose-950/40 border-rose-500/50 text-rose-400"
                      : "bg-gradient-to-r from-red-650 to-rose-700 hover:from-red-600 hover:to-rose-600 border-red-500 text-white animate-pulse"
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  {isFiring ? "DISCHARGING PACKET" : "TEST-FIRE"}
                </button>
              </div>
            </div>

            {/* Viewport footer panel */}
            <div className="p-3 bg-slate-950/80 border-t border-slate-900 flex justify-between items-center font-mono text-[9.5px]">
              <div className="flex gap-4">
                <span className="text-slate-400 flex items-center gap-1">
                  <Gauge className="w-3.5 h-3.5 text-amber-500" />
                  Muzzle Charge: <span className="font-bold text-slate-200">{muzzleCharge}%</span>
                </span>
                <span className="text-slate-400 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-rose-500" />
                  Chamber Temp: <span className={`font-bold transition-all ${firingHeat > 150 ? "text-rose-400 animate-pulse" : "text-slate-200"}`}>{firingHeat}°C</span>
                </span>
                {isFiring && (
                  <span className="text-rose-400 font-bold animate-ping text-[8px] tracking-widest uppercase">
                    ✦ ballistics pulse active ✦
                  </span>
                )}
              </div>
              <span className="text-[9px] text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded bg-emerald-500/5">
                HARDPOINT ALIGNED
              </span>
            </div>
          </div>

          {/* Sentinel Integrity Panel */}
          <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg backdrop-blur-md">
            <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-3 flex items-center gap-1.5 pb-2 border-b border-slate-800/60">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              Sentinel Integrity Assessment
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-slate-950/80 border border-slate-850 rounded text-center">
                <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Weld Boundary</div>
                <div className="text-xs font-mono font-bold text-slate-200 mt-1">0.024 mm</div>
                <div className="text-[9px] text-emerald-400 mt-1">SAFE BOUNDS</div>
              </div>
              <div className="p-3 bg-slate-950/80 border border-slate-850 rounded text-center">
                <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Lattice Structure</div>
                <div className="text-xs font-mono font-bold text-slate-200 mt-1">1024³ Sparse Grid</div>
                <div className="text-[9px] text-emerald-400 mt-1">ZERO LEAKS</div>
              </div>
              <div className="p-3 bg-slate-950/80 border border-slate-850 rounded text-center animate-pulse">
                <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Hash Authentication</div>
                <div className="text-xs font-mono font-bold text-amber-400 mt-1">HSH_BF8E4C91</div>
                <div className="text-[9px] text-amber-400 mt-1">SIGNATURE VALID</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Controls and Compilation Prompts */}
        <div className="xl:col-span-5 space-y-6">
          
          {/* Material & Texture Selectors */}
          <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg backdrop-blur-md space-y-5">
            <div>
              <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-amber-500" />
                Armament Material Shader
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">
                    Chemical Composition Matrix
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "MAT_Obsidian", label: "Volcanic Obsidian", color: "#0a0c10" },
                      { id: "MAT_LuminescentDamascus", label: "Luminescent Damascus", color: "#251233" },
                      { id: "MAT_TacticalCeramic", label: "Tactical Ceramic", color: "#2b2e35" },
                      { id: "MAT_BismuthAlloy", label: "Bismuth Alloy", color: "#16283c" }
                    ].map((mat) => (
                      <button
                        key={mat.id}
                        onClick={() => {
                          setSelectedMaterial(mat.id);
                          onAddLog(`Material updated to: ${mat.label}`);
                        }}
                        className={`p-2.5 rounded border text-left flex items-center gap-2 transition-all ${
                          selectedMaterial === mat.id
                            ? "bg-amber-500/10 border-amber-500 text-amber-400 shadow-md"
                            : "bg-slate-950/50 border-slate-850 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div className="w-3.5 h-3.5 rounded-full border border-slate-700" style={{ backgroundColor: mat.color }} />
                        <span className="text-[10px] font-mono">{mat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">
                    Physical Surface Texture
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "TEX_ArcScarring", label: "Plasma Scarring" },
                      { id: "TEX_LaserEtched", label: "Precision Laser" },
                      { id: "TEX_Distressed", label: "Debris Erosion" },
                      { id: "TEX_SmoothPolished", label: "Mirror Electroplate" }
                    ].map((tex) => (
                      <button
                        key={tex.id}
                        onClick={() => {
                          setSelectedTexture(tex.id);
                          onAddLog(`Surface texture updated to: ${tex.label}`);
                        }}
                        className={`p-2 rounded border text-[10.5px] font-mono text-left transition-all ${
                          selectedTexture === tex.id
                            ? "bg-amber-500/10 border-amber-500 text-amber-400 font-bold"
                            : "bg-slate-950/50 border-slate-850 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        {tex.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Material fine-Tuning (Material Editor) */}
            <div className="p-4 bg-slate-950/90 border border-slate-850 rounded-lg space-y-4">
              <div className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                Material Fine-Tuning Editor
              </div>

              <div className="space-y-3">
                {/* Custom Color Tint Picker */}
                <div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-1">
                    <span>Base Alloy Tint</span>
                    <span className="text-slate-300 font-bold">{customColor}</span>
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => {
                        setCustomColor(e.target.value);
                        onAddLog(`Fine-tuned base alloy color to: ${e.target.value}`, 'info');
                      }}
                      className="w-8 h-8 rounded border border-slate-700 bg-transparent cursor-pointer overflow-hidden p-0"
                    />
                    <div className="flex-1 flex gap-1.5 justify-between">
                      {[
                        { hex: "#080b12", label: "Carbon" },
                        { hex: "#1d4ed8", label: "Ion Blue" },
                        { hex: "#b91c1c", label: "Red" },
                        { hex: "#047857", label: "Green" },
                        { hex: "#a21caf", label: "Void" }
                      ].map((cp) => (
                        <button
                          key={cp.hex}
                          onClick={() => {
                            setCustomColor(cp.hex);
                            onAddLog(`Selected alloy tint preset: ${cp.label}`, 'info');
                          }}
                          className="text-[8px] font-mono border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-400 px-1.5 py-1 rounded hover:text-slate-200"
                        >
                          {cp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Metalness Slider */}
                <div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-0.5">
                    <span>Reflective Metalness</span>
                    <span className="text-slate-300 font-bold">{customMetalness}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={customMetalness}
                    onChange={(e) => setCustomMetalness(Number(e.target.value))}
                    className="w-full accent-amber-500 bg-slate-900 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* Roughness Slider */}
                <div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-0.5">
                    <span>Surface Roughness</span>
                    <span className="text-slate-300 font-bold">{customRoughness}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={customRoughness}
                    onChange={(e) => setCustomRoughness(Number(e.target.value))}
                    className="w-full accent-amber-500 bg-slate-900 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* Emissive core glow */}
                <div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-1">
                    <span>Core Glow Tint</span>
                    <span className="text-slate-300 font-bold">{customEmissiveColor}</span>
                  </div>
                  <div className="flex gap-2">
                    {[
                      { hex: "#fbbf24", label: "Amber" },
                      { hex: "#06b6d4", label: "Cyan" },
                      { hex: "#ec4899", label: "Pink" },
                      { hex: "#10b981", label: "Emerald" },
                      { hex: "#3b82f6", label: "Cobalt" }
                    ].map((glow) => (
                      <button
                        key={glow.hex}
                        onClick={() => {
                          setCustomEmissiveColor(glow.hex);
                          onAddLog(`Adjusted energized core glow: ${glow.label}`, 'info');
                        }}
                        className={`flex-1 text-[8px] font-mono border py-1 rounded transition-all ${
                          customEmissiveColor === glow.hex
                            ? "bg-amber-500/10 border-amber-500 text-amber-400 font-bold"
                            : "bg-slate-900/50 border-slate-800 text-slate-400"
                        }`}
                      >
                        {glow.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Emissive Intensity */}
                <div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-0.5">
                    <span>Core Energy Glow Output</span>
                    <span className="text-slate-300 font-bold">{customEmissiveIntensity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={customEmissiveIntensity}
                    onChange={(e) => setCustomEmissiveIntensity(Number(e.target.value))}
                    className="w-full accent-amber-500 bg-slate-900 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Prominent Exploded View Control Center */}
          <div className="bg-[#0b101c]/80 border-2 border-cyan-500/30 rounded-xl p-5 shadow-xl backdrop-blur-md space-y-4">
            <h3 className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase flex items-center gap-1.5 pb-2 border-b border-slate-800/80">
              <Layers className="w-4 h-4 text-cyan-400 animate-pulse" />
              Tactical Exploded View & decomposition
            </h3>

            <div>
              <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase mb-1.5">
                <span className="flex items-center gap-1">
                  Chassis Expansion Factor
                </span>
                <span className="text-cyan-400 font-bold">{(explodedFactor * 100).toFixed(0)}%</span>
              </div>
              
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={explodedFactor}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setExplodedFactor(val);
                  if (val === 0) {
                    onAddLog("Weapon parts assembled.", "success");
                  } else if (val > 0 && explodedFactor === 0) {
                    onAddLog("Engaging exploded structural decomposition...", "info");
                  }
                }}
                className="w-full accent-cyan-400 bg-slate-950 h-2 rounded-lg appearance-none cursor-pointer border border-slate-800"
              />

              <div className="flex justify-between text-[8px] font-mono text-slate-400 mt-2">
                <button 
                  onClick={() => { setExplodedFactor(0); onAddLog("Weapon parts fully assembled.", "success"); }} 
                  className={`hover:text-cyan-400 border px-2 py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 0 ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/80"}`}
                >
                  Assembled (0%)
                </button>
                <button 
                  onClick={() => { setExplodedFactor(0.4); onAddLog("Partial modular decomposition enabled.", "info"); }} 
                  className={`hover:text-cyan-400 border px-2 py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 0.4 ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/80"}`}
                >
                  Decomposed (40%)
                </button>
                <button 
                  onClick={() => { setExplodedFactor(1.0); onAddLog("Maximum weapon part isolation enabled.", "warn"); }} 
                  className={`hover:text-cyan-400 border px-2 py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 1.0 ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/80"}`}
                >
                  Exploded (100%)
                </button>
              </div>
            </div>

            {/* Part Visibility Filters Checklist */}
            <div className="p-3.5 bg-slate-950/80 border border-slate-850 rounded-lg space-y-2.5">
              <div className="text-[9px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1 mb-1">
                <Cpu className="w-3 h-3 text-cyan-400" />
                Active Chassis Part Toggles
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-300">
                <button
                  onClick={() => {
                    setShowReceiver(!showReceiver);
                    onAddLog(`Receiver Core visibility toggled: ${!showReceiver ? 'ON' : 'OFF'}`);
                  }}
                  className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${
                    showReceiver ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"
                  }`}
                >
                  <span>1. Core Receiver</span>
                  {showReceiver ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>

                <button
                  onClick={() => {
                    setShowStock(!showStock);
                    onAddLog(`Tactical Stock visibility toggled: ${!showStock ? 'ON' : 'OFF'}`);
                  }}
                  className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${
                    showStock ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"
                  }`}
                >
                  <span>2. Stock Frame</span>
                  {showStock ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>

                <button
                  onClick={() => {
                    setShowBarrel(!showBarrel);
                    onAddLog(`Barrel shroud visibility toggled: ${!showBarrel ? 'ON' : 'OFF'}`);
                  }}
                  className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${
                    showBarrel ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"
                  }`}
                >
                  <span>3. Laser Barrel</span>
                  {showBarrel ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>

                <button
                  onClick={() => {
                    setShowRails(!showRails);
                    onAddLog(`Charge rails visibility toggled: ${!showRails ? 'ON' : 'OFF'}`);
                  }}
                  className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${
                    showRails ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"
                  }`}
                >
                  <span>4. Under-Rails</span>
                  {showRails ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>

                <button
                  onClick={() => {
                    setShowOptic(!showOptic);
                    onAddLog(`Sighting optic visibility toggled: ${!showOptic ? 'ON' : 'OFF'}`);
                  }}
                  className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${
                    showOptic ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"
                  }`}
                >
                  <span>5. Optics Sights</span>
                  {showOptic ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>

                <button
                  onClick={() => {
                    const allOn = !showReceiver || !showStock || !showBarrel || !showRails || !showOptic;
                    setShowReceiver(allOn);
                    setShowStock(allOn);
                    setShowBarrel(allOn);
                    setShowRails(allOn);
                    setShowOptic(allOn);
                    onAddLog(allOn ? "All assembly meshes restored." : "All assembly meshes hidden.", allOn ? "success" : "warn");
                  }}
                  className="p-1.5 rounded border border-dashed border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 transition-all flex items-center justify-center gap-1 text-[9px]"
                >
                  <RefreshCw className="w-3 h-3" />
                  Toggle All Parts
                </button>
              </div>
            </div>
          </div>

          {/* Mechanical Simulations sliders & presets */}
          <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg backdrop-blur-md">
            <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-amber-500" />
              Lattice Simulations
            </h3>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500 uppercase mb-1">
                  <span>Muzzle Laser Charge</span>
                  <span className="text-slate-300 font-bold">{muzzleCharge}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="120"
                  value={muzzleCharge}
                  onChange={(e) => setMuzzleCharge(Number(e.target.value))}
                  className="w-full accent-amber-500 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500 uppercase mb-1">
                  <span>Firing Thermal Heat</span>
                  <span className="text-slate-300 font-bold">{firingHeat}°C</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="280"
                  value={firingHeat}
                  onChange={(e) => setFiringHeat(Number(e.target.value))}
                  className="w-full accent-rose-500 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">
                  Atmospheric Simulation Preset
                </label>
                <select
                  value={atmospherePreset}
                  onChange={(e) => {
                    setAtmospherePreset(e.target.value);
                    onAddLog(`Atmosphere model updated to: ${e.target.value.toUpperCase()}`);
                  }}
                  className="w-full text-xs bg-slate-950 border border-slate-800/80 rounded p-2 text-slate-300 focus:outline-none focus:border-amber-500 font-mono"
                >
                  <option value="volcanic_embers">Volcanic Embers // Active Sparks</option>
                  <option value="void_station">Void Orbit // Sodium Volumetric Lighting</option>
                  <option value="frost_sector">Frost Sector // Nitrogen Particulate Drift</option>
                  <option value="cosmic_nebula">Cosmic Nebula // High Density Plasma</option>
                </select>
              </div>
            </div>
          </div>

          {/* Golem Blueprint compiler results */}
          <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
              <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                Golem Reel Compiler
              </h3>
              <button
                onClick={handleForgeReel}
                disabled={isCompilingReel}
                className="text-[9.5px] font-mono font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 rounded uppercase transition-colors disabled:opacity-50"
              >
                COMPILE BLUEPRINT REEL
              </button>
            </div>

            {compiledReelPrompt ? (
              <div className="space-y-3.5 animate-fadeIn">
                <div className="p-3 bg-slate-950/80 border border-slate-850 rounded">
                  <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                    Cinematic Spec Prompt Ready
                  </div>
                  <p className="text-[10.5px] font-mono text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {compiledReelPrompt}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950 border border-amber-500/20 rounded-lg flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div className="text-[10px] font-mono text-slate-400 leading-relaxed">
                    <strong>Omni Pipeline status</strong>: Ready to run atmosphere render logic. The layout incorporates realistic physics, metallic roughness materials, and visual vectoring.
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 border border-dashed border-slate-800 rounded text-slate-500 text-xs font-mono">
                blueprint reel compiler idle.
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
