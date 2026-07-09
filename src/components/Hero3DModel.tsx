import React, { Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Center, Stars } from '@react-three/drei';
import { RefreshCw, Zap, Eye, RotateCw } from 'lucide-react';

interface Hero3DModelProps {
  accentColor: string;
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
    console.warn("GLB Model load failed, rendering procedural hologram fallback:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Actual 3D Model Renderer
function GltfModel({ url, accentColor, modelType }: { url: string; accentColor: string; modelType: 'cuirass' | 'helmet' }) {
  const { scene } = useGLTF(url);
  
  // Custom material adjustments to make it look incredibly cool with the purple/neon theme
  useEffect(() => {
    scene.traverse((child: any) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        
        // Add metallic, slightly glowing sci-fi properties if standard material
        if (child.material) {
          child.material.roughness = 0.25;
          child.material.metalness = 0.85;
          
          // If the model names imply emissive parts, light them up
          if (child.name.toLowerCase().includes('glow') || child.name.toLowerCase().includes('neon')) {
            child.material.emissiveMap = child.material.map;
            child.material.emissiveIntensity = 2.0;
            child.material.emissive = { r: 0.5, g: 0.1, b: 0.8 }; // Purple glow
          }
        }
      }
    });
  }, [scene]);

  const scale = modelType === 'cuirass' ? 2.2 : 1.3;
  const position: [number, number, number] = modelType === 'cuirass' ? [0, -1.2, 0] : [0, -0.6, 0];

  return (
    <primitive 
      object={scene} 
      scale={scale} 
      position={position} 
      rotation={[0, Math.PI / 4, 0]}
    />
  );
}

// Elegant Procedural Hologram Fallback in case GLB can't be rendered
function ProceduralHologram({ accentColor }: { accentColor: string }) {
  return (
    <group rotation={[0, Date.now() * 0.001, 0]}>
      {/* Outer Tactical Cage / Ring */}
      <mesh position={[0, 0, 0]}>
        <torusGeometry args={[1.3, 0.04, 8, 48]} />
        <meshStandardMaterial color={accentColor} wireframe emissive={accentColor} emissiveIntensity={1.5} />
      </mesh>

      {/* Main Core Node (The Cuirass core) */}
      <mesh position={[0, 0, 0]}>
        <octahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial 
          color="#a855f7" 
          wireframe 
          emissive="#a855f7" 
          emissiveIntensity={2} 
          transparent 
          opacity={0.8} 
        />
      </mesh>

      {/* Orbiting particles/nodes */}
      <group rotation={[Math.PI / 4, 0, Date.now() * 0.0005]}>
        <mesh position={[1.5, 0, 0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={1} />
        </mesh>
        <mesh position={[-1.5, 0, 0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={1} />
        </mesh>
      </group>
    </group>
  );
}

// Loading state overlay for the 3D Canvas
function ThreeLoadingSpinner() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 z-20">
      <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
      <span className="font-mono text-[10px] tracking-widest text-cyan-400 uppercase font-bold animate-pulse">
        Transmitting 3D Mesh...
      </span>
    </div>
  );
}

export default function Hero3DModel({ accentColor }: Hero3DModelProps) {
  const [modelType, setModelType] = useState<'cuirass' | 'helmet'>('cuirass');
  const [modelError, setModelError] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  return (
    <div className="relative w-full h-[320px] md:h-[400px] rounded-xl border border-slate-800 bg-[#02050c] overflow-hidden group shadow-2xl">
      {/* Sub-header status tags */}
      <div className="absolute top-3 left-3 right-3 flex justify-between items-center z-20 pointer-events-none">
        <div className="flex gap-1.5 pointer-events-auto">
          <button
            onClick={() => setModelType('cuirass')}
            className={`text-[9px] font-mono border py-1 px-2 rounded-md flex items-center gap-1 font-bold backdrop-blur-sm shadow-md transition-all ${
              modelType === 'cuirass'
                ? 'bg-purple-950/80 border-purple-500/40 text-purple-400'
                : 'bg-slate-950/90 border-slate-800/80 text-slate-500 hover:text-slate-300'
            }`}
            title="Toggle Neural Cuirass"
          >
            <Zap className="w-3 h-3 animate-pulse" />
            CUIRASS
          </button>
          <button
            onClick={() => setModelType('helmet')}
            className={`text-[9px] font-mono border py-1 px-2 rounded-md flex items-center gap-1 font-bold backdrop-blur-sm shadow-md transition-all ${
              modelType === 'helmet'
                ? 'bg-cyan-950/80 border-cyan-500/40 text-cyan-400'
                : 'bg-slate-950/90 border-slate-800/80 text-slate-500 hover:text-slate-300'
            }`}
            title="Toggle Tactical Helmet"
          >
            <Eye className="w-3 h-3 animate-pulse" />
            HELMET
          </button>
        </div>
        
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className="text-[9px] font-mono bg-slate-950/90 border border-slate-800/80 hover:border-cyan-500/30 py-1 px-2 rounded-md text-slate-400 hover:text-white transition-all pointer-events-auto flex items-center gap-1 backdrop-blur-sm shadow-md"
          title="Toggle rotation"
        >
          <RotateCw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
          {autoRotate ? 'ROTATE_ON' : 'ROTATE_OFF'}
        </button>
      </div>

      {/* Grid backing helper lines */}
      <div className="absolute inset-0 bg-cyber-grid opacity-10 pointer-events-none" />

      {/* Three.js Canvas */}
      <Suspense fallback={<ThreeLoadingSpinner />}>
        <Canvas 
          camera={{ position: [0, 0, 4.2], fov: 50 }} 
          id="hero-3d-canvas"
          gl={{ preserveDrawingBuffer: true }}
        >
          {/* Cosmic background stars */}
          <Stars radius={100} depth={50} count={1000} factor={4} saturation={0.5} fade speed={1.5} />

          {/* Dynamic Lighting Setup */}
          <ambientLight intensity={0.6} />
          
          {/* Intense magenta/purple light matching the Purple Cuirass asset */}
          <directionalLight 
            position={[5, 3, 5]} 
            intensity={2.2} 
            color="#a855f7" 
            castShadow 
          />
          
          {/* Vibrant cyber cyan light opposite the purple for depth */}
          <directionalLight 
            position={[-5, -2, 2]} 
            intensity={1.8} 
            color="#06b6d4" 
          />
          
          {/* Rim light highlight from top */}
          <pointLight 
            position={[0, 4, -2]} 
            intensity={2.5} 
            color="#ffffff" 
          />

          <Center>
            <ModelErrorBoundary 
              fallback={
                <ProceduralHologram accentColor={accentColor} />
              }
            >
              <GltfModel 
                url={modelType === 'cuirass' ? "/models/depth-3D-ash-cuirass-purple-a.glb" : "/models/hmi-head-node-a.glb"} 
                accentColor={accentColor} 
                modelType={modelType}
              />
            </ModelErrorBoundary>
          </Center>

          <OrbitControls 
            enableZoom={true} 
            maxDistance={8}
            minDistance={2}
            autoRotate={autoRotate}
            autoRotateSpeed={2.2}
            enableDamping={true}
            dampingFactor={0.05}
          />
        </Canvas>
      </Suspense>

      {/* Interactive HUD Overlay corner brackets */}
      <div className="absolute top-2 left-2 w-3.5 h-3.5 border-t border-l border-slate-700/60 pointer-events-none" />
      <div className="absolute top-2 right-2 w-3.5 h-3.5 border-t border-r border-slate-700/60 pointer-events-none" />
      <div className="absolute bottom-2 left-2 w-3.5 h-3.5 border-b border-l border-slate-700/60 pointer-events-none" />
      <div className="absolute bottom-2 right-2 w-3.5 h-3.5 border-b border-r border-slate-700/60 pointer-events-none" />

      {/* Control Instruction Overlay */}
      <div className="absolute bottom-3 left-3 right-3 text-center pointer-events-none">
        <span className="text-[8.5px] font-mono text-slate-500 uppercase tracking-widest bg-slate-950/80 py-0.5 px-2 rounded backdrop-blur-sm border border-slate-900/50">
          ◀ Left click + Drag to rotate grid camera | Scroll to Zoom ▶
        </span>
      </div>
    </div>
  );
}
