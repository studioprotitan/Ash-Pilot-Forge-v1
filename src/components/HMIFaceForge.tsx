import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  User,
  Sliders,
  CheckCircle,
  Cpu,
  Tv,
  Workflow,
  Network,
  Maximize2,
  Lock,
  Compass,
  FileCheck,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { FaceMeshConfig, BlendshapeState, HMIPanelState } from '../types';

// Let's import our generated high fidelity assets
// (Note: Vite will resolve paths correctly, or we can use the absolute paths relative to root)
import pilotConceptImg from '../assets/images/cst_ert_pilot_concept_1783541522433.jpg';
import headMeshSpecImg from '../assets/images/head_mesh_spec_1783541538288.jpg';
import malePilotConceptImg from '../assets/images/cst_ert_male_pilot_concept_1783541975875.jpg';
import maleHeadMeshSpecImg from '../assets/images/male_head_mesh_spec_1783541989647.jpg';

// Interactive 3D Face Wireframe Component that deforms based on blendshape state
function Interactive3DFace({ blendshapes }: { blendshapes: BlendshapeState }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const pointsRef = useRef<THREE.Points>(null);

  // Generate a procedural high-tech face-like geometry (mask/dome with facial features)
  const [geom, pointsGeom] = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const size = 32;
    const vertices: number[] = [];
    const indices: number[] = [];

    // Create a hemispherical face shield mapping
    for (let i = 0; i < size; i++) {
      const theta = (i / (size - 1)) * Math.PI; // longitude 0 to PI
      for (let j = 0; j < size; j++) {
        const phi = (j / (size - 1)) * Math.PI - Math.PI / 2; // latitude -PI/2 to PI/2

        // Base sphere/oval coordinate
        const radius = 1.0;
        let x = radius * Math.sin(theta) * Math.cos(phi);
        let y = radius * Math.cos(theta) * 1.2; // elongated face
        let z = radius * Math.sin(theta) * Math.sin(phi);

        // Make it look flat/mask-like on the back side to mimic a face shield
        if (z < 0) {
          z = z * 0.15;
        }

        // Add facial contours (nose protrusion, eye sockets, mouth cavity)
        const inNoseArea = Math.abs(x) < 0.15 && y > -0.2 && y < 0.2;
        if (inNoseArea && z > 0) {
          z += 0.16 * (1 - Math.abs(x) / 0.15); // Nose ridge
        }

        const inEyeArea = Math.abs(x) > 0.22 && Math.abs(x) < 0.48 && y > 0.15 && y < 0.38;
        if (inEyeArea && z > 0) {
          z -= 0.08; // Eye hollows
        }

        const inMouthArea = Math.abs(x) < 0.3 && y > -0.55 && y < -0.35;
        if (inMouthArea && z > 0) {
          // Lip contour protrusion
          const mouthDist = Math.sqrt(x * x + (y + 0.45) * (y + 0.45));
          if (mouthDist < 0.2) {
            z += 0.05 * Math.cos((mouthDist / 0.2) * Math.PI);
          }
        }

        vertices.push(x, y, z);
      }
    }

    // Connect vertices with triangles
    for (let i = 0; i < size - 1; i++) {
      for (let j = 0; j < size - 1; j++) {
        const a = i * size + j;
        const b = i * size + j + 1;
        const c = (i + 1) * size + j;
        const d = (i + 1) * size + j + 1;

        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    // Duplicate geometry for the points cloud
    const pGeometry = geometry.clone();

    return [geometry, pGeometry];
  }, []);

  // Update geometry vertices in the render loop based on blendshape state values
  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();

    const posAttr = meshRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const pointsAttr = pointsRef.current?.geometry.attributes.position as THREE.BufferAttribute;
    if (!posAttr) return;

    const basePositions = geom.attributes.position.array as Float32Array;
    const currentPositions = posAttr.array as Float32Array;

    for (let i = 0; i < basePositions.length; i += 3) {
      let x = basePositions[i];
      let y = basePositions[i + 1];
      let z = basePositions[i + 2];

      // Deform based on blendshapes
      // 1. Jaw Open: lower the chin area
      if (y < -0.2) {
        y -= blendshapes.jawOpen * 0.25 * (1.0 - Math.abs(x));
      }

      // 2. Brow Down Left: lower left eyebrow vertices
      if (x < -0.15 && y > 0.22 && y < 0.4) {
        y -= blendshapes.browDownLeft * 0.12;
      }

      // 3. Brow Down Right: lower right eyebrow vertices
      if (x > 0.15 && y > 0.22 && y < 0.4) {
        y -= blendshapes.browDownRight * 0.12;
      }

      // 4. Brow Inner Up
      if (Math.abs(x) < 0.2 && y > 0.22 && y < 0.38) {
        y += blendshapes.browInnerUp * 0.1;
      }

      // 5. Cheek Puff: puff cheeks outward along X axis
      if (Math.abs(x) > 0.25 && y > -0.4 && y < 0.0) {
        const side = x > 0 ? 1 : -1;
        x += side * blendshapes.cheekPuff * 0.15;
      }

      // 6. Smile: pull mouth corners wide and slightly up
      if (Math.abs(x) > 0.15 && Math.abs(x) < 0.32 && y > -0.55 && y < -0.35) {
        const side = x > 0 ? 1 : -1;
        x += side * blendshapes.mouthSmile * 0.08;
        y += blendshapes.mouthSmile * 0.05;
      }

      // 7. Frown: pull mouth corners down
      if (Math.abs(x) > 0.15 && Math.abs(x) < 0.32 && y > -0.55 && y < -0.35) {
        y -= blendshapes.mouthFrown * 0.08;
      }

      // Add a tiny sci-fi ambient data-ripple
      const ripple = Math.sin(t * 4 + y * 2) * 0.01;
      z += ripple;

      currentPositions[i] = x;
      currentPositions[i + 1] = y;
      currentPositions[i + 2] = z;
    }

    posAttr.needsUpdate = true;
    if (pointsAttr) {
      pointsAttr.copy(posAttr);
      pointsAttr.needsUpdate = true;
    }

    // Auto rotate slightly for dynamic viewing
    meshRef.current.rotation.y = Math.sin(t * 0.4) * 0.2;
    if (pointsRef.current) {
      pointsRef.current.rotation.y = meshRef.current.rotation.y;
    }
  });

  return (
    <group position={[0, -0.15, 0]}>
      {/* Semi-transparent Wireframe Shell */}
      <mesh ref={meshRef} geometry={geom}>
        <meshStandardMaterial
          color="#06b6d4"
          wireframe
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Cybernetic glowing vertex node point cloud */}
      <points ref={pointsRef} geometry={pointsGeom}>
        <pointsMaterial
          color="#06b6d4"
          size={0.035}
          transparent
          opacity={0.8}
        />
      </points>

      {/* Solid Backing Mask for depth */}
      <mesh geometry={geom} scale={[0.98, 0.98, 0.98]}>
        <meshStandardMaterial
          color="#020617"
          transparent
          opacity={0.7}
          roughness={0.8}
          metalness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

export default function HMIFaceForge({ activeEmotion }: { activeEmotion?: string }) {
  const [gender, setGender] = useState<'female' | 'male'>('female');

  // Interactive 52 ARKit Blendshape Sliders state
  const [blendshapes, setBlendshapes] = useState<BlendshapeState>({
    browDownLeft: 0.15,
    browDownRight: 0.15,
    browInnerUp: 0.0,
    browOuterUpLeft: 0.0,
    browOuterUpRight: 0.0,
    eyesBlinkLeft: 0.0,
    eyesBlinkRight: 0.0,
    eyesLookDownLeft: 0.0,
    cheekPuff: 0.0,
    jawOpen: 0.05,
    mouthSmile: 0.1,
    mouthFrown: 0.0,
  });

  // Automatically update face mesh positions based on the compiled cognitive activeEmotion
  useEffect(() => {
    if (!activeEmotion) return;

    switch (activeEmotion) {
      case 'Calm':
        setBlendshapes({
          browDownLeft: 0.1,
          browDownRight: 0.1,
          browInnerUp: 0.0,
          browOuterUpLeft: 0.0,
          browOuterUpRight: 0.0,
          eyesBlinkLeft: 0.0,
          eyesBlinkRight: 0.0,
          eyesLookDownLeft: 0.0,
          cheekPuff: 0.0,
          jawOpen: 0.05,
          mouthSmile: 0.15,
          mouthFrown: 0.0,
        });
        break;
      case 'Curious':
        setBlendshapes({
          browDownLeft: 0.0,
          browDownRight: 0.0,
          browInnerUp: 0.6,
          browOuterUpLeft: 0.45,
          browOuterUpRight: 0.45,
          eyesBlinkLeft: 0.0,
          eyesBlinkRight: 0.0,
          eyesLookDownLeft: 0.1,
          cheekPuff: 0.0,
          jawOpen: 0.12,
          mouthSmile: 0.3,
          mouthFrown: 0.0,
        });
        break;
      case 'Angry':
        setBlendshapes({
          browDownLeft: 0.9,
          browDownRight: 0.9,
          browInnerUp: 0.0,
          browOuterUpLeft: 0.0,
          browOuterUpRight: 0.0,
          eyesBlinkLeft: 0.0,
          eyesBlinkRight: 0.0,
          eyesLookDownLeft: 0.0,
          cheekPuff: 0.1,
          jawOpen: 0.25,
          mouthSmile: 0.0,
          mouthFrown: 0.85,
        });
        break;
      case 'Fear':
        setBlendshapes({
          browDownLeft: 0.0,
          browDownRight: 0.0,
          browInnerUp: 0.8,
          browOuterUpLeft: 0.7,
          browOuterUpRight: 0.7,
          eyesBlinkLeft: 0.1,
          eyesBlinkRight: 0.1,
          eyesLookDownLeft: 0.0,
          cheekPuff: 0.0,
          jawOpen: 0.45,
          mouthSmile: 0.0,
          mouthFrown: 0.6,
        });
        break;
      case 'Determined':
        setBlendshapes({
          browDownLeft: 0.5,
          browDownRight: 0.5,
          browInnerUp: 0.0,
          browOuterUpLeft: 0.0,
          browOuterUpRight: 0.0,
          eyesBlinkLeft: 0.0,
          eyesBlinkRight: 0.0,
          eyesLookDownLeft: 0.0,
          cheekPuff: 0.0,
          jawOpen: 0.0,
          mouthSmile: 0.0,
          mouthFrown: 0.2,
        });
        break;
      case 'Inspired':
        setBlendshapes({
          browDownLeft: 0.0,
          browDownRight: 0.0,
          browInnerUp: 0.4,
          browOuterUpLeft: 0.3,
          browOuterUpRight: 0.3,
          eyesBlinkLeft: 0.0,
          eyesBlinkRight: 0.0,
          eyesLookDownLeft: 0.0,
          cheekPuff: 0.0,
          jawOpen: 0.1,
          mouthSmile: 0.9,
          mouthFrown: 0.0,
        });
        break;
      case 'Conflicted':
        setBlendshapes({
          browDownLeft: 0.4,
          browDownRight: 0.0,
          browInnerUp: 0.3,
          browOuterUpLeft: 0.2,
          browOuterUpRight: 0.0,
          eyesBlinkLeft: 0.0,
          eyesBlinkRight: 0.0,
          eyesLookDownLeft: 0.2,
          cheekPuff: 0.0,
          jawOpen: 0.05,
          mouthSmile: 0.0,
          mouthFrown: 0.4,
        });
        break;
      case 'Protective':
        setBlendshapes({
          browDownLeft: 0.2,
          browDownRight: 0.2,
          browInnerUp: 0.2,
          browOuterUpLeft: 0.1,
          browOuterUpRight: 0.1,
          eyesBlinkLeft: 0.0,
          eyesBlinkRight: 0.0,
          eyesLookDownLeft: 0.0,
          cheekPuff: 0.0,
          jawOpen: 0.02,
          mouthSmile: 0.2,
          mouthFrown: 0.1,
        });
        break;
    }
  }, [activeEmotion]);

  // Connection HMI Head node configurations
  const [hmiState, setHmiState] = useState<HMIPanelState>({
    connectionStatus: 'CONNECTED',
    headAsset: 'Belica_Primitive3_LOD0',
    status: 'READY',
    voice: 'READY_ENG_SYNTH',
  });

  const handleSliderChange = (key: keyof BlendshapeState, value: number) => {
    setBlendshapes((prev) => ({ ...prev, [key]: value }));
  };

  const toggleConnection = () => {
    setHmiState((prev) => ({
      ...prev,
      connectionStatus: prev.connectionStatus === 'CONNECTED' ? 'UNCONNECTED' : 'CONNECTED',
    }));
  };

  const handleResetSliders = () => {
    setBlendshapes({
      browDownLeft: 0,
      browDownRight: 0,
      browInnerUp: 0,
      browOuterUpLeft: 0,
      browOuterUpRight: 0,
      eyesBlinkLeft: 0,
      eyesBlinkRight: 0,
      eyesLookDownLeft: 0,
      cheekPuff: 0,
      jawOpen: 0,
      mouthSmile: 0,
      mouthFrown: 0,
    });
  };

  // Compute stats based on the gender selection
  const spec = useMemo(() => {
    if (gender === 'female') {
      return {
        polycount: 18936,
        topology: 'QUAD DOMINANT',
        uvLayout: 'HEAD_UV_01',
        rigReady: 'YES',
        textures: '2K / 4K PBR',
        customization: ['Hair / Helmet', 'Scars / Tattoos', 'Paint / Makeup', 'Augmentations'],
      };
    } else {
      return {
        polycount: 18732,
        topology: 'QUAD DOMINANT',
        uvLayout: 'HEAD_UV_01',
        rigReady: 'YES',
        textures: '2K / 4K PBR',
        customization: ['Beard / Hair', 'Cyber-plates', 'Scars / Tattoos', 'Neural Plugs'],
      };
    }
  }, [gender]);

  return (
    <div className="w-full h-full flex flex-col gap-6" id="hmi-face-forge-dashboard">
      
      {/* Top Row: visual layout reference and spec sheets */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* SECTION 1: CST-ERT PILOT CONCEPT (VISUAL REFERENCE) */}
        <div className="xl:col-span-4 flex flex-col bg-[#0a0f1d]/85 border border-slate-800/80 rounded-2xl overflow-hidden shadow-lg relative">
          <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-cyan-400" />
              <span className="font-display font-medium text-xs tracking-wider text-slate-200 uppercase">
                Image 2 - {gender === 'female' ? 'Female' : 'Male'} Pilot Concept
              </span>
            </div>
            <span className="text-[9px] font-mono text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded bg-emerald-500/5 uppercase">
              60 FPS Confirmed
            </span>
          </div>

          <div className="relative flex-1 bg-slate-950 flex items-center justify-center min-h-[300px] xl:min-h-[460px] max-h-[480px]">
            {/* The generated high-fidelity pilot portrait */}
            <img
              src={gender === 'female' ? pilotConceptImg : malePilotConceptImg}
              alt={gender === 'female' ? "CST-ERT Female Pilot Concept" : "CST-ERT Male Pilot Concept"}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            {/* Ambient sci-fi HUD layer on image */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-4 text-left font-mono">
              <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">
                {gender === 'female' ? 'CST-ERT FEMALE PILOT' : 'CST-ERT MALE PILOT'}
              </div>
              <div className="text-[8px] text-slate-400">
                STABLE LOAD RANGE // WEAPON_INDEX_SAFE
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: GENESIS VERSE - HEAD MESH v1.0 SPEC SHEET */}
        <div className="xl:col-span-5 flex flex-col bg-[#0a0f1d]/85 border border-slate-800/80 rounded-2xl overflow-hidden shadow-lg relative">
          <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-500" />
              <span className="font-display font-medium text-xs tracking-wider text-slate-200 uppercase">
                Image {gender === 'female' ? '4' : '3'} - Head Mesh Spec Sheet
              </span>
            </div>
            {/* Toggle Male / Female Mesh */}
            <div className="flex items-center gap-1.5 bg-slate-900 px-1.5 py-0.5 rounded-lg border border-slate-800">
              <button
                onClick={() => setGender('female')}
                className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider transition-all ${
                  gender === 'female' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/20' : 'text-slate-500 hover:text-slate-400'
                }`}
                id="btn-gender-female"
              >
                Female
              </button>
              <button
                onClick={() => setGender('male')}
                className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider transition-all ${
                  gender === 'male' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20' : 'text-slate-500 hover:text-slate-400'
                }`}
                id="btn-gender-male"
              >
                Male
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 flex-1 max-h-[480px]">
            {/* Mesh Wireframe Visual on the Left */}
            <div className="relative bg-slate-950/80 border-r border-slate-800/60 flex items-center justify-center overflow-hidden min-h-[220px] md:min-h-0">
              <img
                src={gender === 'female' ? headMeshSpecImg : maleHeadMeshSpecImg}
                alt={gender === 'female' ? "Female Head Mesh Topology Sheet" : "Male Head Mesh Topology Sheet"}
                className="w-full h-full object-cover opacity-85 hover:opacity-100 transition-opacity"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 to-transparent pointer-events-none" />
              <span className="absolute bottom-3 left-3 font-mono text-[9px] text-slate-400 uppercase tracking-widest">
                QUAD TOPOLOGY v1.0
              </span>
            </div>

            {/* Spec stats details on the Right */}
            <div className="p-5 flex flex-col justify-between bg-[#0b101f]">
              <div className="flex flex-col gap-4">
                <div className="border-b border-slate-800/60 pb-2">
                  <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
                    GENESIS VERSE SPEC
                  </div>
                  <div className="font-display font-bold text-md text-slate-100 mt-0.5 uppercase">
                    {gender} Base Head Mesh
                  </div>
                </div>

                <div className="flex flex-col gap-3 font-mono text-[11px]">
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-500">POLYCOUNT:</span>
                    <span className="text-slate-300 font-medium">{spec.polycount.toLocaleString()} TRIS</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-500">TOPOLOGY:</span>
                    <span className="text-slate-300 font-medium">{spec.topology}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-500">UV LAYOUT:</span>
                    <span className="text-slate-300 font-medium">{spec.uvLayout}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-500">RIG READY:</span>
                    <span className="text-emerald-400 font-bold">{spec.rigReady}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-900">
                    <span className="text-slate-500">TEXTURE SETS:</span>
                    <span className="text-slate-300 font-medium">{spec.textures} PBR</span>
                  </div>
                </div>
              </div>

              {/* Customization Details */}
              <div className="mt-4 pt-3 border-t border-slate-800/60">
                <div className="text-[9px] font-mono text-amber-500 uppercase tracking-widest mb-2">
                  CUSTOMIZATION LIMITS:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {spec.customization.map((c, idx) => (
                    <span
                      key={idx}
                      className="text-[9px] font-mono bg-slate-900/60 text-slate-400 border border-slate-800 px-2 py-0.5 rounded"
                    >
                      • {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: KEY BLENDSHAPE CATEGORIES GRID */}
        <div className="xl:col-span-3 flex flex-col bg-[#0a0f1d]/85 border border-slate-800/80 rounded-2xl p-5 shadow-lg relative justify-between max-h-[480px]">
          <div>
            <div className="flex items-center gap-1.5 border-b border-slate-800/80 pb-2.5 mb-4">
              <Network className="w-4 h-4 text-rose-500 animate-pulse" />
              <span className="font-display font-medium text-xs tracking-wider text-slate-200 uppercase">
                Key Blendshape Categories
              </span>
            </div>

            {/* Grid of facial categories */}
            <div className="flex flex-col gap-2.5 overflow-y-auto max-h-[350px]">
              {[
                { name: 'Brow Target', count: 8, active: true, color: 'text-amber-400 border-amber-500/20 bg-amber-500/5' },
                { name: 'Eyes Target', count: 12, active: true, color: 'text-cyan-400 border-cyan-500/20 bg-cyan-500/5' },
                { name: 'Nose Target', count: 6, active: true, color: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5' },
                { name: 'Mouth Target', count: 12, active: true, color: 'text-rose-400 border-rose-500/20 bg-rose-500/5' },
                { name: 'Jaw Target', count: 6, active: true, color: 'text-indigo-400 border-indigo-500/20 bg-indigo-500/5' },
                { name: 'Expressions', count: 8, active: true, color: 'text-purple-400 border-purple-500/20 bg-purple-500/5' },
                { name: 'Peach Fuzz', count: 'FEMALE ONLY', active: gender === 'female', color: 'text-slate-400 border-slate-800 bg-slate-900/40' },
              ].map((category) => (
                <div
                  key={category.name}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl border font-mono text-[11px] transition-all ${
                    category.active ? category.color : 'opacity-30 border-dashed border-slate-800'
                  }`}
                >
                  <span className="font-medium">{category.name}</span>
                  <span className="font-bold bg-black/30 px-1.5 py-0.5 rounded text-[10px]">
                    {category.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <span className="text-[9px] font-mono text-slate-500 text-center uppercase tracking-wider mt-2 block">
            52 total ARKit blendshape categories ready
          </span>
        </div>

      </div>

      {/* Bottom Row: Interactive 3D face viewport and ARKit Sliders console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* VIEWPORT: The interactive 3D procedural face model */}
        <div className="lg:col-span-5 bg-[#080c16] border border-slate-800 rounded-2xl overflow-hidden min-h-[350px] lg:min-h-[460px] relative flex flex-col">
          <div className="absolute top-4 left-4 font-mono text-[10px] text-slate-500 z-10 flex flex-col gap-1 pointer-events-none">
            <div>NODE: {hmiState.headAsset}</div>
            <div>STATUS: {hmiState.connectionStatus}</div>
            <div>MESH_TOPOLOGY: PBR_READY</div>
          </div>

          <div className="absolute bottom-4 right-4 font-mono text-[9px] text-slate-500 text-right pointer-events-none">
            <div>3D FACE MASK GRID</div>
            <div>DRAG TO ROTATE FACE</div>
          </div>

          <div className="flex-1 w-full h-full">
            <Canvas camera={{ position: [0, 0, 2.5], fov: 45 }}>
              <ambientLight intensity={0.4} />
              <directionalLight position={[2, 3, 4]} intensity={1.5} />
              <pointLight position={[-2, -1, 3]} intensity={0.6} color="#06b6d4" />
              
              <InteractiveDFaceContainer blendshapes={blendshapes} hmiState={hmiState} />
              
              <OrbitControls
                enableZoom={false}
                maxPolarAngle={Math.PI / 1.8}
                minPolarAngle={Math.PI / 2.2}
              />
            </Canvas>
          </div>

          {/* Connection Diagram indicator matching the bottom right of uploaded design */}
          <div className="p-4 border-t border-slate-800/60 bg-[#0a0f1d] flex flex-col gap-2">
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
              <span>HMI DATA ROUTER LINK</span>
              <button
                onClick={toggleConnection}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[9px] font-mono uppercase tracking-widest transition-all ${
                  hmiState.connectionStatus === 'CONNECTED'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30 animate-pulse'
                }`}
                id="btn-toggle-hmi-connection"
              >
                {hmiState.connectionStatus === 'CONNECTED' ? (
                  <>
                    <ToggleRight className="w-4 h-4 shrink-0" /> Connected
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-4 h-4 shrink-0" /> Unconnected
                  </>
                )}
              </button>
            </div>

            {/* Visual flow diagram */}
            <div className="flex items-center justify-between bg-slate-950/60 px-4 py-3 rounded-xl border border-slate-900 text-[10px] font-mono mt-1">
              <div className="flex flex-col items-center">
                <span className="text-slate-400">HMI HEAD NODE</span>
                <span className="text-cyan-400 font-bold text-[9px]">Belica_primitive3</span>
                <span className="text-[8px] text-emerald-400 mt-0.5">READY</span>
              </div>

              <div className="flex-1 flex items-center justify-center gap-1 px-3">
                <div className={`h-[1px] flex-1 ${hmiState.connectionStatus === 'CONNECTED' ? 'bg-emerald-500' : 'bg-rose-500/30'} relative`}>
                  <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full ${
                    hmiState.connectionStatus === 'CONNECTED' ? 'bg-emerald-400 animate-ping' : 'bg-rose-500'
                  }`} />
                </div>
              </div>

              <div className="flex flex-col items-center">
                <span className="text-slate-400">ARKit 52</span>
                <span className="text-cyan-400 font-bold text-[9px]">BLENDSHAPES</span>
                <span className={`text-[8px] mt-0.5 ${hmiState.connectionStatus === 'CONNECTED' ? 'text-emerald-400' : 'text-rose-500'}`}>
                  {hmiState.connectionStatus === 'CONNECTED' ? 'CONNECTED' : 'UNCONNECTED'}
                </span>
              </div>

              <div className="flex-1 flex items-center justify-center gap-1 px-3">
                <div className={`h-[1px] flex-1 ${hmiState.connectionStatus === 'CONNECTED' ? 'bg-emerald-500' : 'bg-rose-500/30'} relative`} />
              </div>

              <div className="flex flex-col items-center">
                <span className="text-slate-400">CONTROLS</span>
                <span className="text-cyan-400 font-bold text-[9px]">SLIDERS</span>
                <span className={`text-[8px] mt-0.5 ${hmiState.connectionStatus === 'CONNECTED' ? 'text-emerald-400' : 'text-rose-500'}`}>
                  {hmiState.connectionStatus === 'CONNECTED' ? 'ACTIVE' : 'UNCONNECTED'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CONTROLLER: ARKit 52 Slider console */}
        <div className="lg:col-span-7 bg-[#0a0f1d]/85 border border-slate-800/80 rounded-2xl p-5 flex flex-col shadow-lg relative">
          
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <h3 className="font-display font-medium text-xs tracking-wider text-slate-200 uppercase">
                Image 5 - HMI Blendshape Sliders (ARKit 52)
              </h3>
            </div>
            <button
              onClick={handleResetSliders}
              className="text-[10px] font-mono px-2.5 py-1 bg-slate-900 border border-slate-800 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
              id="btn-reset-blendshapes"
            >
              Reset Sliders
            </button>
          </div>

          {/* Active status alerts */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-slate-950/40 border border-slate-900 p-2.5 rounded-xl flex flex-col font-mono text-[10px]">
              <span className="text-slate-500">HEAD ASSET:</span>
              <span className="text-slate-300 font-medium truncate">Belica_primitive3</span>
            </div>
            <div className="bg-slate-950/40 border border-slate-900 p-2.5 rounded-xl flex flex-col font-mono text-[10px]">
              <span className="text-slate-500">VOICE NODAL:</span>
              <span className="text-emerald-400 font-medium">READY</span>
            </div>
            <div className="bg-slate-950/40 border border-slate-900 p-2.5 rounded-xl flex flex-col font-mono text-[10px]">
              <span className="text-slate-500">BLENDSHAPES:</span>
              <span className="text-cyan-400 font-medium">52 TOTAL (ARKit)</span>
            </div>
          </div>

          {/* The Sliders */}
          <div className="flex-1 flex flex-col gap-4 overflow-y-auto max-h-[260px] pr-2">
            
            {/* If unconnected, show lock overlay or alert overlay */}
            {hmiState.connectionStatus === 'UNCONNECTED' && (
              <div className="absolute inset-x-5 top-28 bottom-5 bg-slate-950/80 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center text-center p-6 border border-dashed border-rose-500/20 rounded-2xl">
                <Lock className="w-8 h-8 text-rose-500 mb-2.5 animate-pulse" />
                <span className="text-xs font-mono text-rose-400 uppercase tracking-widest font-bold">Sliders Locked</span>
                <p className="text-[11px] text-slate-400 max-w-sm mt-1 leading-relaxed">
                  The HMI head node is currently unconnected to the telemetry stream. Activate the connection toggle on the left to control the face mesh.
                </p>
              </div>
            )}

            {/* Brow sliders */}
            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-mono text-amber-500 uppercase tracking-widest border-b border-slate-900 pb-1">
                Brow Targets
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Brow Down Left</span>
                    <span className="text-cyan-400">{blendshapes.browDownLeft.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.browDownLeft}
                    onChange={(e) => handleSliderChange('browDownLeft', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-browDownLeft"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Brow Down Right</span>
                    <span className="text-cyan-400">{blendshapes.browDownRight.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.browDownRight}
                    onChange={(e) => handleSliderChange('browDownRight', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-browDownRight"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Brow Inner Up</span>
                    <span className="text-cyan-400">{blendshapes.browInnerUp.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.browInnerUp}
                    onChange={(e) => handleSliderChange('browInnerUp', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-browInnerUp"
                  />
                </div>
              </div>
            </div>

            {/* Eyes sliders */}
            <div className="flex flex-col gap-3 mt-2">
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest border-b border-slate-900 pb-1">
                Eye Targets
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Eyes Blink Left</span>
                    <span className="text-cyan-400">{blendshapes.eyesBlinkLeft.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.eyesBlinkLeft}
                    onChange={(e) => handleSliderChange('eyesBlinkLeft', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-eyesBlinkLeft"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Eyes Blink Right</span>
                    <span className="text-cyan-400">{blendshapes.eyesBlinkRight.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.eyesBlinkRight}
                    onChange={(e) => handleSliderChange('eyesBlinkRight', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-eyesBlinkRight"
                  />
                </div>
              </div>
            </div>

            {/* Mouth & Jaw sliders */}
            <div className="flex flex-col gap-3 mt-2">
              <span className="text-[10px] font-mono text-rose-400 uppercase tracking-widest border-b border-slate-900 pb-1">
                Mouth & Jaw Targets
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Jaw Open</span>
                    <span className="text-cyan-400">{blendshapes.jawOpen.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.jawOpen}
                    onChange={(e) => handleSliderChange('jawOpen', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-jawOpen"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Cheek Puff</span>
                    <span className="text-cyan-400">{blendshapes.cheekPuff.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.cheekPuff}
                    onChange={(e) => handleSliderChange('cheekPuff', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-cheekPuff"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Mouth Smile</span>
                    <span className="text-cyan-400">{blendshapes.mouthSmile.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.mouthSmile}
                    onChange={(e) => handleSliderChange('mouthSmile', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-mouthSmile"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-mono mb-1">
                    <span className="text-slate-400">Mouth Frown</span>
                    <span className="text-cyan-400">{blendshapes.mouthFrown.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={blendshapes.mouthFrown}
                    onChange={(e) => handleSliderChange('mouthFrown', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    id="slider-mouthFrown"
                  />
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}

// Wrapper to prevent canvas compile context collision
function InteractiveDFaceContainer({ blendshapes, hmiState }: { blendshapes: BlendshapeState; hmiState: HMIPanelState }) {
  return (
    <Interactive3DFace blendshapes={hmiState.connectionStatus === 'CONNECTED' ? blendshapes : {
      browDownLeft: 0,
      browDownRight: 0,
      browInnerUp: 0,
      browOuterUpLeft: 0,
      browOuterUpRight: 0,
      eyesBlinkLeft: 0,
      eyesBlinkRight: 0,
      eyesLookDownLeft: 0,
      cheekPuff: 0,
      jawOpen: 0,
      mouthSmile: 0,
      mouthFrown: 0,
    }} />
  );
}
