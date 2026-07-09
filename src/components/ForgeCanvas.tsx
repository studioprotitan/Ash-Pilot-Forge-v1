import React, { useRef, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Float } from '@react-three/drei';
import { Image as ImageIcon, Eye, X } from 'lucide-react';
import * as THREE from 'three';
import { SDFParams, DeformationParams, ForgePart, GenerationState, EnvironmentLighting } from '../types';

interface ForgeCanvasProps {
  sdfParams: SDFParams;
  deformationParams: DeformationParams;
  parts: ForgePart[];
  genState: GenerationState;
  lighting: EnvironmentLighting;
  selectedPartId: string;
  pulseTrigger: { partId: string; timestamp: number };
  onRotateMesh?: (rot: number) => void;
}

// Procedural helmet mesh that deforms based on SDF and Deformation Parameters
function PilotHelmet({
  sdfParams,
  deformationParams,
  parts,
  genState,
  selectedPartId,
  pulseTrigger,
}: {
  sdfParams: SDFParams;
  deformationParams: DeformationParams;
  parts: ForgePart[];
  genState: GenerationState;
  selectedPartId: string;
  pulseTrigger: { partId: string; timestamp: number };
}) {
  const groupRef = useRef<THREE.Group>(null);
  const visorRef = useRef<THREE.Mesh>(null);

  // References to keep track of dynamic emissive pulses and active materials
  const lastTriggerRef = useRef(0);
  const pulseIntensities = useRef<{ [partId: string]: number }>({});
  const materialRefs = useRef<{ [partId: string]: THREE.MeshStandardMaterial[] }>({});

  // Capture pulse trigger event
  if (pulseTrigger && pulseTrigger.timestamp !== lastTriggerRef.current) {
    lastTriggerRef.current = pulseTrigger.timestamp;
    pulseIntensities.current[pulseTrigger.partId] = 1.0;
  }

  // Apply real-time deformations and animations in the render loop
  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();

    // Subtle breathing/floating motion based on generation state
    const floatOffset = Math.sin(t * 1.5) * 0.04;
    groupRef.current.position.y = floatOffset;

    // Apply continuous rotational deformation (twist simulation) in render loop
    if (deformationParams.twist > 0) {
      groupRef.current.rotation.y = (t * 0.15) * deformationParams.twist;
    } else {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, 0, 0.1);
    }

    // Decay the pulse values exponentially/linearly
    Object.keys(pulseIntensities.current).forEach((key) => {
      if (pulseIntensities.current[key] > 0.01) {
        pulseIntensities.current[key] -= delta * 1.6; // Decays over ~0.6 seconds
        if (pulseIntensities.current[key] < 0) {
          pulseIntensities.current[key] = 0;
        }
      }
    });

    // Dynamically update the material emissive intensity in THREE.js
    parts.forEach((part) => {
      const mats = materialRefs.current[part.id];
      if (!mats || mats.length === 0) return;

      const pulseAmt = pulseIntensities.current[part.id] || 0;
      const isSelected = selectedPartId === part.id;

      mats.forEach((mat) => {
        // Base baseline emissive intensity from material state or fallback defaults
        let baseEmissiveIntensity = part.material.emissiveIntensity ?? 0;

        // Custom continuous animations for specific parts (e.g. Visor and Antenna)
        if (part.type === 'visor') {
          const heartbeatPulse = 0.8 + Math.sin(t * 4) * 0.2;
          baseEmissiveIntensity = heartbeatPulse * (genState.status === 'reconstructing' ? 2.0 : 1.2);
        } else if (part.type === 'antenna') {
          // Soft antenna beacon blink
          const blink = 0.6 + Math.sin(t * 6) * 0.4;
          baseEmissiveIntensity = blink * (part.material.emissiveIntensity || 1.5);
        }

        // Selected parts get a cyan/emissive highlighted cyber glow if no emissive is set
        const hasCustomEmissive = part.material.emissive && part.material.emissive !== '#000000';
        const activeEmissiveColor = hasCustomEmissive 
          ? part.material.emissive 
          : (isSelected ? '#06b6d4' : '#000000');

        mat.emissive.set(activeEmissiveColor);

        // Apply pulse bump + selection breathing factor
        if (isSelected) {
          const breatheFactor = 0.5 + Math.sin(t * 5) * 0.3; // Breathing highlights
          mat.emissiveIntensity = baseEmissiveIntensity + breatheFactor * 1.0 + pulseAmt * 4.0;
        } else {
          // If not selected, we still pulse if it's being modified/toggled
          if (pulseAmt > 0.01 && !hasCustomEmissive) {
            mat.emissive.set('#06b6d4'); // cyber highlight pulse
            mat.emissiveIntensity = pulseAmt * 4.0;
          } else {
            mat.emissiveIntensity = baseEmissiveIntensity + pulseAmt * 4.0;
          }
        }
      });
    });
  });

  // Calculate scales and offsets from parameters
  const baseScale: [number, number, number] = useMemo(() => {
    const inflateFactor = 1 + deformationParams.inflate;
    return [
      sdfParams.boxWidth * 0.9 * inflateFactor,
      sdfParams.sphereRadius * 0.9 * inflateFactor,
      1.0 * inflateFactor
    ];
  }, [sdfParams.boxWidth, sdfParams.sphereRadius, deformationParams.inflate]);

  // Deformation bending effect (curves the back of helmet)
  const bendOffset = useMemo(() => {
    return deformationParams.bend * 0.15;
  }, [deformationParams.bend]);

  // Safely clear stale material references when parts/active state changes
  useMemo(() => {
    materialRefs.current = {};
  }, [parts]);

  // Helper to dynamically cache standard materials for real-time emissive manipulation
  const registerMaterial = (partId: string) => (el: THREE.MeshStandardMaterial | null) => {
    if (el) {
      if (!materialRefs.current[partId]) {
        materialRefs.current[partId] = [];
      }
      if (!materialRefs.current[partId].includes(el)) {
        materialRefs.current[partId].push(el);
      }
    }
  };

  return (
    <group ref={groupRef}>
      {parts.map((part) => {
        if (!part.active) return null;

        // Base helmet shape (procedural SDF-deformed shell)
        if (part.type === 'base') {
          return (
            <group key={part.id}>
              {/* Main dome */}
              <mesh castShadow receiveShadow scale={baseScale} position={[0, 0, -bendOffset]}>
                <sphereGeometry args={[1, 64, 64]} />
                <meshStandardMaterial
                  ref={registerMaterial(part.id)}
                  color={part.material.color}
                  metalness={part.material.metalness}
                  roughness={part.material.roughness}
                  envMapIntensity={1.5}
                />
              </mesh>

              {/* Rear ventilation ridge / Spine */}
              <mesh castShadow position={[0, -0.1, -0.8 - bendOffset]} rotation={[0.2 + deformationParams.bend * 0.1, 0, 0]}>
                <boxGeometry args={[0.2, 1.2, 0.4]} />
                <meshStandardMaterial
                  ref={registerMaterial(part.id)}
                  color={part.material.color}
                  metalness={part.material.metalness + 0.1}
                  roughness={0.4}
                />
              </mesh>
            </group>
          );
        }

        // Helmet reflective visors
        if (part.type === 'visor') {
          const visorScale: [number, number, number] = [
            0.8 * baseScale[0],
            0.6 * baseScale[1],
            0.8 * baseScale[2]
          ];
          return (
            <mesh
              key={part.id}
              ref={visorRef}
              castShadow
              position={[0, 0.15, 0.45 - bendOffset * 0.5]}
              rotation={[0.1, 0, 0]}
              scale={visorScale}
            >
              <sphereGeometry args={[0.9, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial
                ref={registerMaterial(part.id)}
                color={part.material.color}
                metalness={part.material.metalness}
                roughness={part.material.roughness}
                emissive={part.material.emissive}
                emissiveIntensity={part.material.emissiveIntensity}
                transparent
                opacity={0.9}
              />
            </mesh>
          );
        }

        // Side audio/comm filter canisters
        if (part.type === 'filter') {
          return (
            <group key={part.id}>
              {/* Left filter */}
              <mesh
                castShadow
                position={[-1.0 * baseScale[0], -0.2, 0.1 - bendOffset]}
                rotation={[0, 0.3, -0.2]}
              >
                <cylinderGeometry args={[0.3, 0.35, 0.5, 32]} />
                <meshStandardMaterial
                  ref={registerMaterial(part.id)}
                  color={part.material.color}
                  metalness={part.material.metalness}
                  roughness={part.material.roughness}
                />
              </mesh>
              {/* Right filter (only if mirrored) */}
              {(part.mirror !== false) && (
                <mesh
                  castShadow
                  position={[1.0 * baseScale[0], -0.2, 0.1 - bendOffset]}
                  rotation={[0, -0.3, 0.2]}
                >
                  <cylinderGeometry args={[0.3, 0.35, 0.5, 32]} />
                  <meshStandardMaterial
                    ref={registerMaterial(part.id)}
                    color={part.material.color}
                    metalness={part.material.metalness}
                    roughness={part.material.roughness}
                  />
                </mesh>
              )}
            </group>
          );
        }

        // Tactical Antenna modules
        if (part.type === 'antenna') {
          return (
            <group key={part.id}>
              {/* Right Antenna (Primary) */}
              <group position={[0.7 * baseScale[0], 0.6 * baseScale[1], -0.3 - bendOffset]}>
                <mesh castShadow rotation={[0, 0, -0.25]}>
                  <cylinderGeometry args={[0.03, 0.05, 0.8, 16]} />
                  <meshStandardMaterial
                    ref={registerMaterial(part.id)}
                    color={part.material.color}
                    metalness={0.9}
                    roughness={0.2}
                  />
                </mesh>
                {/* Antenna Indicator Glow Tip */}
                <mesh position={[0.1, 0.4, 0]}>
                  <sphereGeometry args={[0.06, 16, 16]} />
                  <meshStandardMaterial
                    ref={registerMaterial(part.id)}
                    color={part.material.emissive}
                    emissive={part.material.emissive}
                    emissiveIntensity={1.5}
                  />
                </mesh>
              </group>
              
              {/* Left Antenna (Mirrored - only if mirrored) */}
              {part.mirror && (
                <group position={[-0.7 * baseScale[0], 0.6 * baseScale[1], -0.3 - bendOffset]}>
                  <mesh castShadow rotation={[0, 0, 0.25]}>
                    <cylinderGeometry args={[0.03, 0.05, 0.8, 16]} />
                    <meshStandardMaterial
                      ref={registerMaterial(part.id)}
                      color={part.material.color}
                      metalness={0.9}
                      roughness={0.2}
                    />
                  </mesh>
                  {/* Antenna Indicator Glow Tip */}
                  <mesh position={[-0.1, 0.4, 0]}>
                    <sphereGeometry args={[0.06, 16, 16]} />
                    <meshStandardMaterial
                      ref={registerMaterial(part.id)}
                      color={part.material.emissive}
                      emissive={part.material.emissive}
                      emissiveIntensity={1.5}
                    />
                  </mesh>
                </group>
              )}
            </group>
          );
        }

        // Bottom neck harness ring
        if (part.type === 'neck') {
          return (
            <mesh
              key={part.id}
              castShadow
              position={[0, -0.85, -bendOffset * 0.8]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[1, 0.95, 1]}
            >
              <torusGeometry args={[0.85 * baseScale[0], 0.16, 16, 64]} />
              <meshStandardMaterial
                ref={registerMaterial(part.id)}
                color={part.material.color}
                metalness={part.material.metalness}
                roughness={part.material.roughness}
                emissive="#0d1b2a"
              />
            </mesh>
          );
        }

        return null;
      })}
    </group>
  );
}

// Interactive Sparse Cube Grid representing the Scattered SDF Fields of Sparcubes
function SparseGrid({
  resolution,
  genState,
}: {
  resolution: 16 | 64 | 256 | 1024;
  genState: GenerationState;
}) {
  const instancedRef = useRef<THREE.InstancedMesh>(null);

  // Generate discrete sparse grid positions within a bounding cube
  const voxelData = useMemo(() => {
    const points: [number, number, number][] = [];
    const step = 0.55;
    const range = 2; // Size of bounding forge cube

    // Distribute sparse voxels procedurally around the central helmet volume
    for (let x = -range; x <= range; x += step) {
      for (let y = -range; y <= range; y += step) {
        for (let z = -range; z <= range; z += step) {
          // Keep points mostly on a hollow sphere/cube shell representing sparse scatter
          const dist = Math.sqrt(x*x + y*y + z*z);
          if (dist > 0.8 && dist < 1.7) {
            // Decimate points based on active sparse density or resolution settings
            const probability = resolution === 16 ? 0.08 : resolution === 64 ? 0.15 : 0.28;
            if (Math.random() < probability) {
              points.push([x, y, z]);
            }
          }
        }
      }
    }
    return points;
  }, [resolution]);

  // Animate voxel positions or size in real-time based on reconstruction state
  useFrame((state) => {
    if (!instancedRef.current) return;
    const t = state.clock.getElapsedTime();
    const tempObj = new THREE.Object3D();

    voxelData.forEach((pos, idx) => {
      // Dynamic breathing scale for voxels
      let scale = 0.035;

      if (genState.status === 'reconstructing') {
        // High energy wave effect sweeping through voxels during VAE reconstruction
        const wave = Math.sin(t * 8 - (pos[0] + pos[1] + pos[2]) * 2) * 0.5 + 0.5;
        scale = 0.015 + wave * 0.045;
      } else {
        // Subtle ambient neon twinkle
        const twinkle = Math.sin(t * 2 + idx * 0.5) * 0.3 + 0.7;
        scale = 0.02 * twinkle;
      }

      tempObj.position.set(pos[0], pos[1], pos[2]);
      tempObj.scale.set(scale, scale, scale);
      tempObj.updateMatrix();
      instancedRef.current!.setMatrixAt(idx, tempObj.matrix);
    });

    instancedRef.current.instanceMatrix.needsUpdate = true;
  });

  // Glowing cyan/amber color based on status
  const color = useMemo(() => {
    if (genState.status === 'reconstructing') return new THREE.Color('#f59e0b'); // amber during forge
    if (genState.status === 'completed') return new THREE.Color('#06b6d4'); // cyan complete
    return new THREE.Color('#475569'); // slate gray standby
  }, [genState.status]);

  return (
    <instancedMesh
      ref={instancedRef}
      args={[new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), voxelData.length]}
    >
      <meshBasicMaterial
        color={color}
        transparent
        opacity={genState.status === 'reconstructing' ? 0.7 : 0.3}
        wireframe={resolution > 64}
      />
    </instancedMesh>
  );
}

// Bounding box frame representing the Sparcubes scatter bounds (1024³ domain)
function ForgeCage({ genState }: { genState: GenerationState }) {
  const lineRef = useRef<THREE.LineSegments>(null);

  useFrame((state) => {
    if (!lineRef.current) return;
    const t = state.clock.getElapsedTime();
    if (genState.status === 'reconstructing') {
      // Rotate quickly during forge
      lineRef.current.rotation.y = t * 0.4;
    } else {
      lineRef.current.rotation.y = t * 0.03;
    }
  });

  return (
    <lineSegments ref={lineRef}>
      <boxGeometry args={[3.2, 3.2, 3.2]} />
      <lineBasicMaterial
        color={genState.status === 'reconstructing' ? '#f59e0b' : '#334155'}
        transparent
        opacity={0.25}
      />
    </lineSegments>
  );
}

export default function ForgeCanvas({
  sdfParams,
  deformationParams,
  parts,
  genState,
  lighting,
  selectedPartId,
  pulseTrigger,
}: ForgeCanvasProps) {
  const [showReference, setShowReference] = useState(false);

  return (
    <div className="relative w-full h-full bg-[#080b12] rounded-2xl border border-slate-800 overflow-hidden" id="3d-forge-canvas-viewport">
      {/* 3D viewport coordinate markers */}
      <div className="absolute top-4 left-4 font-mono text-[10px] text-slate-500 z-10 flex flex-col gap-1 pointer-events-none">
        <div>SYS_GRID: ACTIVE</div>
        <div>DOM_RESOL: {genState.resolution}³ SPARCUBES</div>
        <div>SDF_FIELD: SCATTER_OK</div>
      </div>

      {/* Floating Design Reference Panel */}
      <div className="absolute top-4 right-4 z-20 flex flex-col items-end">
        <button
          onClick={() => setShowReference(!showReference)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-mono border transition-all ${
            showReference
              ? 'bg-amber-500/15 border-amber-500/35 text-amber-400 shadow-lg shadow-amber-500/5'
              : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
          id="btn-suit-reference"
          title="Toggle Suit Design Reference"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>SUIT_REF: {showReference ? 'ACTIVE' : 'STANDBY'}</span>
        </button>

        {showReference && (
          <div className="mt-2 w-[220px] sm:w-[260px] border border-slate-800 bg-[#080d1a]/95 backdrop-blur-md rounded-xl p-2.5 shadow-2xl animate-fade-in flex flex-col gap-2 relative" id="suit-ref-card">
            <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5">
              <span className="text-[9px] font-mono text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1">
                <Eye className="w-3 h-3" /> TACTICAL_REF_01
              </span>
              <button
                onClick={() => setShowReference(false)}
                className="text-slate-500 hover:text-slate-300 transition-colors"
                type="button"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            
            {/* Image frame */}
            <div className="relative rounded-lg overflow-hidden border border-slate-800 bg-slate-950 p-0.5">
              <div className="absolute inset-0 bg-scanlines pointer-events-none opacity-20 z-10" />
              <img
                src="/images/suit_forge_reference.png"
                alt="Suit Design Reference"
                className="w-full h-auto aspect-square object-cover rounded-md filter brightness-90 hover:brightness-100 transition-all duration-300"
                referrerPolicy="no-referrer"
              />
            </div>
            
            <div className="text-[8px] font-mono text-slate-500 leading-normal uppercase">
              // DESIGN REF: SUIT_FORGE
            </div>
          </div>
        )}
      </div>

      <div className="absolute bottom-4 right-4 font-mono text-[10px] text-slate-500 z-10 text-right pointer-events-none">
        <div>AXIS: X/Y/Z REALTIME</div>
        <div>GL_RENDERER: WEBGIL_CORE</div>
      </div>

      {/* Loading & Reconstruction Overlays */}
      {genState.status === 'reconstructing' && (
        <div className="absolute inset-0 bg-[#080b12]/65 backdrop-blur-[1px] flex flex-col items-center justify-center z-20 pointer-events-none">
          <div className="text-amber-500 font-display font-medium tracking-widest text-lg mb-2 uppercase animate-pulse scifi-glow-amber">
            Sparconv-VAE Reconstructing...
          </div>
          <div className="w-56 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-300"
              style={{ width: `${genState.reconstructionStep}%` }}
            />
          </div>
          <div className="text-[10px] font-mono text-slate-400 mt-2">
            STEP: MESH_DEFORM_ACCUM ({genState.reconstructionStep}%)
          </div>
        </div>
      )}

      {/* R3F Canvas Container */}
      <Canvas shadows camera={{ position: [0, 0, 3.8], fov: 45 }}>
        {/* Sleek studio lighting */}
        <ambientLight intensity={lighting.ambientIntensity} />
        <directionalLight
          position={lighting.dirPosition}
          intensity={lighting.dirIntensity}
          color={lighting.dirColor}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-lighting.dirPosition[0], lighting.dirPosition[1], -lighting.dirPosition[2]]} intensity={lighting.dirIntensity * 0.3} color={lighting.dirColor} />
        <pointLight position={[0, -2, 2]} intensity={lighting.pointIntensity} color={lighting.pointColor} />

        {/* Floating assembly animation container */}
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.25}>
          <group position={[0, 0.1, 0]}>
            {/* The primary procedurally deformed helmet model */}
            <PilotHelmet
              sdfParams={sdfParams}
              deformationParams={deformationParams}
              parts={parts}
              genState={genState}
              selectedPartId={selectedPartId}
              pulseTrigger={pulseTrigger}
            />

            {/* Scattered sparse grid cubes overlay */}
            <SparseGrid resolution={genState.resolution} genState={genState} />

            {/* Surrounding bounding grid cage */}
            <ForgeCage genState={genState} />
          </group>
        </Float>

        {/* Soft ground shadows for immersion */}
        <ContactShadows
          position={[0, -1.5, 0]}
          opacity={0.6}
          scale={5}
          blur={2.4}
          far={4}
        />

        {/* Camera interaction orbital limits */}
        <OrbitControls
          enableZoom={true}
          maxDistance={6.0}
          minDistance={1.8}
          maxPolarAngle={Math.PI / 1.7}
          minPolarAngle={Math.PI / 4}
        />
      </Canvas>
    </div>
  );
}
