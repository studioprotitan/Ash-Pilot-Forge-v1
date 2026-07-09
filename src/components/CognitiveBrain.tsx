import React, { useState, useEffect, useMemo, Suspense, useRef } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF, Center, Stars } from "@react-three/drei";
import { Agent, PresetEvent } from "../types";
import { validateCQLPacket, repairCQLPacket } from "../utils/cqlValidator";
import {
  Sparkles,
  Cpu,
  Layers,
  Activity,
  Terminal,
  Volume2,
  FileText,
  Copy,
  Check,
  RotateCcw,
  Zap,
  Award,
  Sliders,
  Play,
  AlertTriangle,
  User,
  Heart,
  MessageSquareCode,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RefreshCw,
  Compass,
  Palette,
  Info,
  HelpCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SyncMetricD3Chart, DataPoint } from "./SyncMetricD3Chart";

interface CognitiveBrainProps {
  sdfParams: {
    sphereRadius: number;
    boxWidth: number;
    blendSmoothness: number;
  };
  deformationParams: {
    twist: number;
    bend: number;
    inflate: number;
  };
  onEmotionChange: (emotion: string) => void;
  activeEmotion: string;
}

const INITIAL_AGENTS: Agent[] = [
  {
    id: "Pilot_001",
    name: "Aegis-01",
    role: "Heavy Rig Pilot",
    traits: ["Stoic", "Loyal", "Analytical"],
    emotion: "Calm",
    memoryContext: "Pledged contract support to Scribe-7 on Route 12. Retains strong memory of severe system disruptions inside high-pressure spatial rifts.",
    activeMission: "Escorting Oracle Scribe",
    avatarSeed: "pilot",
    color: "from-blue-500 to-cyan-500",
  },
  {
    id: "Oracle_Scribe",
    name: "Scribe-7",
    role: "System Chronicler",
    traits: ["Analytical", "Cautious", "Compassionate"],
    emotion: "Curious",
    memoryContext: "Previously mapped primary sector rifts and noted unusual, synchronized signal outputs originating from Central Oracle Node.",
    activeMission: "Mapping Spacial Rift",
    avatarSeed: "scribe",
    color: "from-purple-500 to-pink-500",
  },
  {
    id: "Bounty_Hunter",
    name: "Vandal-9",
    role: "Tactical Operative",
    traits: ["Aggressive", "Reckless", "Stoic"],
    emotion: "Determined",
    memoryContext: "Secured exclusive bounty coordinates on local Rift Nodes. Historically hostile to unrecognized pilot signals entering active territory.",
    activeMission: "Securing Territory Sector",
    avatarSeed: "hunter",
    color: "from-amber-500 to-red-500",
  },
];

const PRESET_EVENTS: PresetEvent[] = [
  {
    id: "ev_1",
    label: "Spatial Rift Detection",
    eventText: "A hyper-dense temporal spatial rift opens up 50 meters ahead, emitting strange geometric signals.",
    defaultMemory: "Previously logged a similar rift on sector 9 that resulted in severe system navigation scrambles.",
    defaultOracle: "Oracle advises caution: spatial pressure is peaking. Risk factor is critical."
  },
  {
    id: "ev_2",
    label: "Oracle Priority Broadcast",
    eventText: "A broad-spectrum alert broadcast streams from the Central Oracle Node: 'Unidentified raider hulls spotted on Route 12.'",
    defaultMemory: "Promised protection to Scribe-7 on Route 12 under local escort contract.",
    defaultOracle: "Oracle advises tactical redirection. Shift probability matrix towards passive evasion."
  },
  {
    id: "ev_3",
    label: "Unrecognized SOS Beacon",
    eventText: "An unrecognized emergency beacon fires from an obsolete cargo chassis stranded in a nearby debris field.",
    defaultMemory: "No record of this cargo chassis in central transit manifests. Might be a pirate decoy trap.",
    defaultOracle: "Oracle status: Ambient noise is low. Situational visibility stands at 82%."
  }
];

// Error Boundary to handle missing file or context loading errors safely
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
    console.warn("GLB Helmet Model load failed, rendering procedural hologram fallback:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface HelmetModelProps {
  explodedFactor: number;
  customColor: string;
  customMetalness: number;
  customRoughness: number;
  customEmissiveIntensity: number;
  customEmissiveColor: string;
  showVisor: boolean;
  showDome: boolean;
  showFilters: boolean;
  showComms: boolean;
  showCollar: boolean;
}

// Resilient GLTF Helmet Loader
function GltfHelmetModel({
  explodedFactor,
  customColor,
  customMetalness,
  customRoughness,
  customEmissiveIntensity,
  customEmissiveColor,
  showVisor,
  showDome,
  showFilters,
  showComms,
  showCollar
}: HelmetModelProps) {
  const { scene } = useGLTF("/models/hmi-head-node-a.glb");
  const originalPositions = useRef<Map<string, THREE.Vector3>>(new Map());

  // Cache original positions
  useEffect(() => {
    scene.traverse((child: any) => {
      if (child.isMesh) {
        if (!originalPositions.current.has(child.uuid)) {
          originalPositions.current.set(child.uuid, child.position.clone());
        }
      }
    });
  }, [scene]);

  // Handle live explosion positions
  useEffect(() => {
    scene.traverse((child: any) => {
      if (child.isMesh) {
        const originalPos = originalPositions.current.get(child.uuid);
        if (originalPos) {
          const name = (child.name || "").toLowerCase();
          const match = name.match(/\d+/);
          const index = match ? parseInt(match[0], 10) : 0;

          let dir = new THREE.Vector3();

          // High fidelity explosion vectors mapped to parts
          if (name.includes("visor") || name.includes("glass") || name.includes("lens") || name.includes("eye") || name.includes("screen")) {
            dir.set(0, 0, 1.4); // moves forward on Z axis
          } else if (name.includes("filter") || name.includes("vent") || name.includes("jaw") || name.includes("cheek") || name.includes("mouth") || name.includes("breath")) {
            dir.set(0, -0.6, 1.0); // moves forward-down
          } else if (name.includes("ear") || name.includes("comms") || name.includes("antenna") || name.includes("receiver") || name.includes("side")) {
            const xSign = originalPos.x >= 0 ? 1 : -1;
            dir.set(xSign * 1.5, 0, 0); // moves outward left or right
          } else if (name.includes("dome") || name.includes("crown") || name.includes("top") || name.includes("shell") || name.includes("cap") || name.includes("skull")) {
            dir.set(0, 1.5, 0); // moves straight up
          } else if (name.includes("neck") || name.includes("collar") || name.includes("bottom") || name.includes("harness")) {
            dir.set(0, -1.4, 0); // moves straight down
          } else {
            // General radial expansion fallback
            if (originalPos.length() > 0.05) {
              dir.copy(originalPos).normalize().multiplyScalar(1.0);
            } else {
              // Center pieces distribute on index modulo
              if (index % 5 === 0) dir.set(0, 1.2, 0);
              else if (index % 5 === 1) dir.set(0, 0, 1.2);
              else if (index % 5 === 2) dir.set(-1.2, 0, 0);
              else if (index % 5 === 3) dir.set(1.2, 0, 0);
              else dir.set(0, -1.2, 0);
            }
          }

          child.position.copy(originalPos).addScaledVector(dir, explodedFactor);
        }
      }
    });
  }, [scene, explodedFactor]);

  // Handle live materials and part visibility
  useEffect(() => {
    scene.traverse((child: any) => {
      if (child.isMesh) {
        if (!child.userData.originalMaterial) {
          child.userData.originalMaterial = child.material;
          child.material = child.material.clone();
        }

        const name = (child.name || "").toLowerCase();
        const match = name.match(/\d+/);
        const index = match ? parseInt(match[0], 10) : 0;

        // Custom styling modifiers
        child.material.color.set(customColor);
        child.material.metalness = customMetalness;
        child.material.roughness = customRoughness;

        if (child.material.emissive) {
          child.material.emissive.set(customEmissiveColor);
          child.material.emissiveIntensity = customEmissiveIntensity;
        }

        // Apply checkboxes
        if (name.includes("visor") || name.includes("glass") || name.includes("lens") || name.includes("eye") || name.includes("screen") || index % 5 === 0) {
          child.visible = showVisor;
        } else if (name.includes("dome") || name.includes("crown") || name.includes("top") || name.includes("shell") || name.includes("cap") || name.includes("skull") || index % 5 === 1) {
          child.visible = showDome;
        } else if (name.includes("filter") || name.includes("vent") || name.includes("jaw") || name.includes("cheek") || name.includes("mouth") || name.includes("breath") || index % 5 === 2) {
          child.visible = showFilters;
        } else if (name.includes("ear") || name.includes("comms") || name.includes("antenna") || name.includes("receiver") || name.includes("side") || index % 5 === 3) {
          child.visible = showComms;
        } else {
          child.visible = showCollar;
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
    showVisor,
    showDome,
    showFilters,
    showComms,
    showCollar
  ]);

  return <primitive object={scene} scale={1.25} position={[0, -0.4, 0]} />;
}

// Procedural Hologram Fallback matching Sparc3D wireframes
function ProceduralHelmetFallback({
  explodedFactor,
  customColor,
  customMetalness,
  customRoughness,
  customEmissiveIntensity,
  customEmissiveColor,
  showVisor,
  showDome,
  showFilters,
  showComms,
  showCollar
}: HelmetModelProps) {
  return (
    <group rotation={[0, Math.PI / 4, 0]}>
      {/* 1. Visor Screen */}
      {showVisor && (
        <mesh position={[0, 0.15 + explodedFactor * 0.5, 0.65 + explodedFactor * 0.9]} castShadow>
          <boxGeometry args={[0.9, 0.45, 0.2]} />
          <meshStandardMaterial
            color={customEmissiveColor}
            emissive={customEmissiveColor}
            emissiveIntensity={customEmissiveIntensity * 1.5}
            transparent
            opacity={0.8}
            wireframe
          />
        </mesh>
      )}

      {/* 2. Top Skull Dome */}
      {showDome && (
        <mesh position={[0, 0.5 + explodedFactor * 1.0, 0]} castShadow>
          <sphereGeometry args={[0.9, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color={customColor}
            metalness={customMetalness}
            roughness={customRoughness}
            wireframe
          />
        </mesh>
      )}

      {/* 3. Breathing Cheek Filters (Left and Right) */}
      {showFilters && (
        <group position={[0, -0.2 - explodedFactor * 0.4, 0.4 + explodedFactor * 0.6]}>
          <mesh position={[-0.45, 0, 0]} rotation={[Math.PI / 4, 0, Math.PI / 4]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.3, 12]} />
            <meshStandardMaterial color={customColor} metalness={customMetalness} roughness={customRoughness} wireframe />
          </mesh>
          <mesh position={[0.45, 0, 0]} rotation={[Math.PI / 4, 0, -Math.PI / 4]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.3, 12]} />
            <meshStandardMaterial color={customColor} metalness={customMetalness} roughness={customRoughness} wireframe />
          </mesh>
        </group>
      )}

      {/* 4. Side Comms Antennas (Left and Right) */}
      {showComms && (
        <group position={[0, 0.1, 0]}>
          <mesh position={[-0.95 - explodedFactor * 0.9, 0, 0]} castShadow>
            <boxGeometry args={[0.15, 0.5, 0.4]} />
            <meshStandardMaterial color={customColor} metalness={customMetalness} roughness={customRoughness} wireframe />
          </mesh>
          <mesh position={[0.95 + explodedFactor * 0.9, 0, 0]} castShadow>
            <boxGeometry args={[0.15, 0.5, 0.4]} />
            <meshStandardMaterial color={customColor} metalness={customMetalness} roughness={customRoughness} wireframe />
          </mesh>
        </group>
      )}

      {/* 5. Bottom Collar Harness */}
      {showCollar && (
        <mesh position={[0, -0.65 - explodedFactor * 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.8, 0.95, 0.3, 24, 1, true]} />
          <meshStandardMaterial
            color={customColor}
            metalness={customMetalness}
            roughness={customRoughness}
            wireframe
          />
        </mesh>
      )}
    </group>
  );
}

export const CognitiveBrain: React.FC<CognitiveBrainProps> = ({
  sdfParams,
  deformationParams,
  onEmotionChange,
  activeEmotion
}) => {
  const [agents, setAgents] = useState<Agent[]>(INITIAL_AGENTS);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("Pilot_001");
  const [activeAgent, setActiveAgent] = useState<Agent>(INITIAL_AGENTS[0]);

  const [perceptionText, setPerceptionText] = useState(PRESET_EVENTS[0].eventText);
  const [memoryContext, setMemoryContext] = useState(PRESET_EVENTS[0].defaultMemory);
  const [oracleGuidance, setOracleGuidance] = useState(PRESET_EVENTS[0].defaultOracle || "");

  // Synthesis logs
  const [isCompiling, setIsCompiling] = useState(false);
  const [compilationStep, setCompilationStep] = useState<string>("");
  const [compilationResult, setCompilationResult] = useState<any | null>(null);
  const [cqlPacketJsonString, setCqlPacketJsonString] = useState<string>("");
  const [confidenceHistory, setConfidenceHistory] = useState<number[]>([0.72, 0.85, 0.68, 0.91, 0.88]);

  // Rolling neural load history for D3 sync metric graph
  const [d3History, setD3History] = useState<DataPoint[]>(() => {
    const initial: DataPoint[] = [];
    const baseVal = activeEmotion === "Calm" ? 18 : 25;
    for (let i = 0; i < 20; i++) {
      initial.push({
        index: i,
        value: Math.max(5, Math.min(95, baseVal + Math.floor(Math.random() * 8) - 4)),
        timestamp: new Date(Date.now() - (20 - i) * 1500).toLocaleTimeString()
      });
    }
    return initial;
  });

  // Periodic stream update for the live-updating D3 neural load stats
  useEffect(() => {
    const interval = setInterval(() => {
      setD3History((prev) => {
        const nextIndex = prev.length > 0 ? prev[prev.length - 1].index + 1 : 0;
        let targetBase = 22;
        let range = 6;
        const currentEmotion = activeAgent?.emotion || activeEmotion || "Calm";
        if (currentEmotion === "Calm") {
          targetBase = 18;
          range = 4;
        } else if (currentEmotion === "Curious") {
          targetBase = 25;
          range = 6;
        } else if (currentEmotion === "Angry") {
          targetBase = 65;
          range = 15;
        } else if (currentEmotion === "Fear") {
          targetBase = 72;
          range = 18;
        } else if (currentEmotion === "Determined") {
          targetBase = 35;
          range = 8;
        } else if (currentEmotion === "Inspired") {
          targetBase = 28;
          range = 7;
        } else if (currentEmotion === "Conflicted") {
          targetBase = 48;
          range = 12;
        } else if (currentEmotion === "Protective") {
          targetBase = 26;
          range = 6;
        }

        const nextValue = Math.max(5, Math.min(98, Math.floor(targetBase + (Math.random() * range) - (range / 2))));
        const newPoint: DataPoint = {
          index: nextIndex,
          value: nextValue,
          timestamp: new Date().toLocaleTimeString()
        };

        const updated = [...prev, newPoint];
        return updated.slice(-25);
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [activeAgent?.emotion, activeEmotion]);

  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [repairLog, setRepairLog] = useState<string[]>([]);
  const [showRepairFeedback, setShowRepairFeedback] = useState(false);

  // Helmet Explorer Custom States
  const [activeSubTab, setActiveSubTab] = useState<'analyzer' | 'explorer'>('explorer'); // Default to explorer so user directly sees the helmet
  const [isZenFocus, setIsZenFocus] = useState(false);
  const [explodedFactor, setExplodedFactor] = useState(0.0);
  const [helmetColor, setHelmetColor] = useState("#0a0e1a");
  const [helmetMetalness, setHelmetMetalness] = useState(0.95);
  const [helmetRoughness, setHelmetRoughness] = useState(0.12);
  const [helmetEmissiveColor, setHelmetEmissiveColor] = useState("#06b6d4"); // Cyan
  const [helmetEmissiveIntensity, setHelmetEmissiveIntensity] = useState(1.5);
  const [helmetRotate, setHelmetRotate] = useState(true);

  // Sub-part visibility states
  const [showVisor, setShowVisor] = useState(true);
  const [showDome, setShowDome] = useState(true);
  const [showFilters, setShowFilters] = useState(true);
  const [showComms, setShowComms] = useState(true);
  const [showCollar, setShowCollar] = useState(true);

  // Live telemetry diagnostic logger inside the viewer
  const [telemetryLog, setTelemetryLog] = useState<string[]>([
    "SYS_INIT: Quantum neural telemetry active.",
    "SCAN_RESOLVED: Futuristic Helmet mesh public/models/hmi-head-node-a.glb loaded.",
    "STATUS: Sparc3D VAE system alignment optimized at 99.8%."
  ]);

  const addTelemetry = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setTelemetryLog(prev => [`[${time}] ${msg}`, ...prev.slice(0, 10)]);
  };

  // Synchronize active agent selection
  useEffect(() => {
    const current = agents.find((a) => a.id === selectedAgentId);
    if (current) {
      setActiveAgent(current);
      setMemoryContext(current.memoryContext);
    }
  }, [selectedAgentId, agents]);

  useEffect(() => {
    if (compilationResult) {
      setCqlPacketJsonString(JSON.stringify(compilationResult, null, 2));
    }
  }, [compilationResult]);

  const validationResult = useMemo(() => {
    if (!cqlPacketJsonString) return null;
    try {
      const parsed = JSON.parse(cqlPacketJsonString);
      return validateCQLPacket(parsed);
    } catch (e: any) {
      return {
        valid: false,
        errors: [`JSON Syntax Error: ${e.message}`],
        warnings: []
      };
    }
  }, [cqlPacketJsonString]);

  const parsedPacket = useMemo(() => {
    try {
      return JSON.parse(cqlPacketJsonString);
    } catch {
      return compilationResult || null;
    }
  }, [cqlPacketJsonString, compilationResult]);

  const loadPresetEvent = (preset: PresetEvent) => {
    setPerceptionText(preset.eventText);
    setMemoryContext(preset.defaultMemory);
    setOracleGuidance(preset.defaultOracle || "");
  };

  const updateAgentField = (field: keyof Agent, value: any) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === activeAgent.id ? { ...a, [field]: value } : a))
    );
  };

  // Sound chimes
  const playEmotionalChime = (emotion: string) => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Incorporate SDF values to dynamically stretch/skew the pitch
      const pitchMultiplier = 1.0 + (sdfParams.sphereRadius - 1.2) * 0.2;

      switch (emotion) {
        case "Calm":
          osc.frequency.setValueAtTime(440 * pitchMultiplier, ctx.currentTime);
          osc.type = "sine";
          break;
        case "Curious":
          osc.frequency.setValueAtTime(587.33 * pitchMultiplier, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(880 * pitchMultiplier, ctx.currentTime + 0.35);
          osc.type = "sine";
          break;
        case "Angry":
          osc.frequency.setValueAtTime(220 * pitchMultiplier, ctx.currentTime);
          osc.frequency.linearRampToValueAtTime(110 * pitchMultiplier, ctx.currentTime + 0.4);
          osc.type = "sawtooth";
          break;
        case "Fear":
          osc.frequency.setValueAtTime(329.63 * pitchMultiplier, ctx.currentTime);
          osc.frequency.linearRampToValueAtTime(220 * pitchMultiplier, ctx.currentTime + 0.3);
          osc.type = "triangle";
          break;
        case "Determined":
          osc.frequency.setValueAtTime(349.23 * pitchMultiplier, ctx.currentTime);
          osc.frequency.setValueAtTime(523.25 * pitchMultiplier, ctx.currentTime + 0.15);
          osc.type = "sine";
          break;
        case "Inspired":
          osc.frequency.setValueAtTime(523.25 * pitchMultiplier, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(1046.50 * pitchMultiplier, ctx.currentTime + 0.55);
          osc.type = "sine";
          break;
        case "Conflicted":
          osc.frequency.setValueAtTime(293.66 * pitchMultiplier, ctx.currentTime);
          osc.frequency.setValueAtTime(311.13 * pitchMultiplier, ctx.currentTime + 0.25);
          osc.type = "triangle";
          break;
        case "Protective":
          osc.frequency.setValueAtTime(261.63 * pitchMultiplier, ctx.currentTime);
          osc.frequency.setValueAtTime(392.00 * pitchMultiplier, ctx.currentTime + 0.2);
          osc.type = "sine";
          break;
        default:
          osc.frequency.setValueAtTime(440 * pitchMultiplier, ctx.currentTime);
          osc.type = "sine";
      }

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch (e) {
      console.warn("Audio synthesis blocked:", e);
    }
  };

  const handleCompile = async () => {
    setIsCompiling(true);
    setCompilationResult(null);
    setCompilationStep("Initializing synap-mesh...");
    playEmotionalChime(activeAgent.emotion);

    const steps = [
      "Accessing Scribe neural relay...",
      "Encoding perception matrix...",
      "Correlating active SDF geometries...",
      "Interfacing port 3000 local stream...",
      "Assembling Gemini-3.5 cognitive pathways...",
      "Synthesizing consciousness nodes..."
    ];

    for (const step of steps) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      setCompilationStep(step);
    }

    try {
      const res = await fetch("/api/gemini/compile-cognition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: activeAgent.id,
          traits: activeAgent.traits,
          emotion: activeAgent.emotion,
          perception: perceptionText,
          memory: memoryContext,
          oracleGuidance: oracleGuidance,
          activeMission: activeAgent.activeMission
        })
      });

      if (!res.ok) throw new Error("Compilation server failed");
      const data = await res.json();
      setCompilationResult(data);

      if (data && typeof data.confidence === "number") {
        setConfidenceHistory((prev) => {
          const next = [...prev, data.confidence];
          return next.slice(-5);
        });
      }

      if (data.emotion) {
        onEmotionChange(data.emotion);
        updateAgentField("emotion", data.emotion);
        playEmotionalChime(data.emotion);
      }
    } catch (err) {
      console.error(err);
      // Fallback
      const fallback = {
        emotion: activeAgent.emotion,
        intent: "intercept_anomaly",
        confidence: 0.88,
        priority: 2,
        target: "spatial_rift_alpha",
        context: {
          mission: activeAgent.activeMission,
          danger: "Medium",
          userEmail: "metrocitycolumbia@gmail.com"
        },
        fourthWallMessage: `Consciousness loop active. metrocitycolumbia@gmail.com, I read you on port 3000. Your current physical layout parameters of Twist = ${deformationParams.twist.toFixed(2)}, Bend = ${deformationParams.bend.toFixed(2)} are impacting my neural load.`
      };
      setCompilationResult(fallback);
      if (fallback.emotion) {
        onEmotionChange(fallback.emotion);
      }
    } finally {
      setIsCompiling(false);
      setCompilationStep("");
    }
  };

  const triggerViolation = (type: "confidence" | "emotion" | "remove_priority" | "reset") => {
    if (!compilationResult) return;
    setShowRepairFeedback(false);
    try {
      const copy = JSON.parse(JSON.stringify(compilationResult));
      if (type === "confidence") {
        copy.confidence = 1.95;
      } else if (type === "emotion") {
        copy.emotion = "Delirious";
      } else if (type === "remove_priority") {
        delete copy.priority;
      } else if (type === "reset") {
        setCqlPacketJsonString(JSON.stringify(compilationResult, null, 2));
        return;
      }
      setCqlPacketJsonString(JSON.stringify(copy, null, 2));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSmartRepair = () => {
    const defaultTemplate = compilationResult || {
      agentId: activeAgent.id,
      intent: "repaired_system_fallback",
      emotion: activeAgent.emotion || "Calm",
      confidence: 0.9,
      priority: 3,
      target: "repaired_node",
      context: {
        mission: activeAgent.activeMission || "Default backup mission",
        danger: "Low"
      },
      timestamp: new Date().toISOString()
    };

    const result = repairCQLPacket(cqlPacketJsonString, defaultTemplate);
    setCqlPacketJsonString(result.repairedText);
    if (result.fixesApplied.length > 0) {
      setRepairLog(result.fixesApplied);
    } else {
      setRepairLog(["Validation: No changes needed. The packet matches all structural rules and schema constraints perfectly."]);
    }
    setShowRepairFeedback(true);
  };

  const copyToClipboard = () => {
    if (!cqlPacketJsonString) return;
    navigator.clipboard.writeText(cqlPacketJsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderExpressivePortrait = (emotion: string) => {
    switch (emotion) {
      case "Calm":
        return (
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute w-16 h-16 rounded-full border-2 border-cyan-500/30 bg-cyan-500/5 animate-[pulse_3s_infinite]" />
            <div className="w-8 h-8 rounded-full border-2 border-cyan-400 flex items-center justify-center">
              <div className="w-2 h-2 bg-cyan-400 rounded-full animate-ping" />
            </div>
          </div>
        );
      case "Curious":
        return (
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute inset-4 grid grid-cols-3 gap-1 opacity-25">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="w-1.5 h-1.5 bg-fuchsia-500 rounded-sm animate-pulse" />
              ))}
            </div>
            <div className="w-10 h-10 rounded-lg border-2 border-fuchsia-400 rotate-45 flex items-center justify-center animate-[spin_8s_linear_infinite]" />
          </div>
        );
      case "Angry":
        return (
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute w-12 h-12 bg-rose-600/10 rounded-full animate-ping" />
            <div className="w-12 h-12 border-2 border-dashed border-rose-500 rounded-full animate-[spin_3s_linear_infinite]" />
            <div className="absolute w-6 h-6 bg-rose-500/20 border border-rose-500 flex items-center justify-center">
              <div className="w-2 h-2 bg-rose-600 rounded-full" />
            </div>
          </div>
        );
      case "Fear":
        return (
          <div className="relative w-24 h-24 flex items-center justify-center animate-bounce">
            <div className="absolute w-14 h-14 border border-amber-500/40 rounded-full scale-110" />
            <div className="flex gap-1 justify-center">
              <div className="w-2 h-5 bg-amber-400/40 rounded" />
              <div className="w-2 h-8 bg-amber-400/70 rounded" />
              <div className="w-2 h-5 bg-amber-400/40 rounded" />
            </div>
          </div>
        );
      case "Determined":
        return (
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute w-14 h-14 border border-dashed border-emerald-500/40 rounded-full animate-[spin_10s_linear_infinite]" />
            <div className="w-8 h-8 bg-emerald-950/40 border border-emerald-400 rounded-sm flex items-center justify-center">
              <div className="w-3 h-3 bg-emerald-500 rotate-45" />
            </div>
          </div>
        );
      case "Inspired":
        return (
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute w-8 h-8 bg-purple-500/20 blur-md rounded-full animate-pulse" />
            <div className="w-6 h-6 bg-purple-400 rounded-full flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white animate-spin" />
            </div>
          </div>
        );
      case "Conflicted":
        return (
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute w-10 h-10 border-2 border-amber-400/30 rounded-full -translate-x-2" />
            <div className="absolute w-10 h-10 border-2 border-cyan-400/30 rounded-full translate-x-2" />
          </div>
        );
      case "Protective":
        return (
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute w-16 h-10 border border-blue-400/40 bg-blue-950/20 rounded-md" />
            <div className="w-6 h-6 rounded-full border-2 border-blue-300 flex items-center justify-center" />
          </div>
        );
      default:
        return (
          <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center text-zinc-500 font-mono text-[9px]">
            IDLE
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Zen Focus Mode Fullscreen Overlay */}
      <AnimatePresence>
        {isZenFocus && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="fixed inset-0 z-50 bg-[#02050c] flex flex-col font-sans scifi-grid-bg text-slate-100 overflow-hidden select-none"
            id="helmet-zen-focus-stage"
          >
            {/* Ambient cyber grid backing */}
            <div className="absolute inset-0 bg-cyber-grid opacity-15 pointer-events-none" />

            {/* Float Top Bar Header */}
            <div className="absolute top-0 left-0 w-full p-4 bg-gradient-to-b from-slate-950 to-transparent flex justify-between items-center z-30">
              <div className="flex items-center gap-3 bg-slate-950/80 px-4 py-2 rounded-xl border border-slate-800/80 backdrop-blur-md">
                <div className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-ping" />
                <div className="flex flex-col font-mono">
                  <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">TACTICAL HELMET CORE ANALYSIS</span>
                  <span className="text-[8.5px] text-slate-500 font-bold">MAPPED: public/models/hmi-head-node-a.glb</span>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsZenFocus(false);
                  addTelemetry("Returned from Zen Focus Mode to main cockpit panel.");
                }}
                className="flex items-center gap-2 px-4 py-2.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/30 hover:border-rose-500 rounded-xl font-mono text-xs font-bold text-rose-200 hover:text-white transition-all duration-300 shadow-lg shadow-rose-950/50"
              >
                <Minimize2 className="w-4 h-4" />
                EXIT ZEN FOCUS
              </button>
            </div>

            {/* Absolute Fullscreen 3D Canvas stage */}
            <div className="flex-1 w-full h-full relative bg-dot-grid">
              <Canvas shadows camera={{ position: [0, 0, 3.8], fov: 45 }}>
                <ambientLight intensity={helmetRotate ? 0.4 : 0.6} />
                <pointLight position={[5, 8, 5]} intensity={2.0} castShadow />
                <pointLight position={[-5, -4, -5]} intensity={0.7} />
                <directionalLight position={[0, 4, 3]} intensity={1.5} color="#ffffff" />
                <directionalLight position={[-4, 2, -3]} intensity={1.5} color={helmetEmissiveColor} />
                
                <Suspense fallback={null}>
                  <Stars radius={120} depth={60} count={1200} factor={4} saturation={0.5} fade speed={1.2} />
                  <Center>
                    <ModelErrorBoundary fallback={
                      <ProceduralHelmetFallback
                        explodedFactor={explodedFactor}
                        customColor={helmetColor}
                        customMetalness={helmetMetalness}
                        customRoughness={helmetRoughness}
                        customEmissiveIntensity={helmetEmissiveIntensity}
                        customEmissiveColor={helmetEmissiveColor}
                        showVisor={showVisor}
                        showDome={showDome}
                        showFilters={showFilters}
                        showComms={showComms}
                        showCollar={showCollar}
                      />
                    }>
                      <GltfHelmetModel
                        explodedFactor={explodedFactor}
                        customColor={helmetColor}
                        customMetalness={helmetMetalness}
                        customRoughness={helmetRoughness}
                        customEmissiveIntensity={helmetEmissiveIntensity}
                        customEmissiveColor={helmetEmissiveColor}
                        showVisor={showVisor}
                        showDome={showDome}
                        showFilters={showFilters}
                        showComms={showComms}
                        showCollar={showCollar}
                      />
                    </ModelErrorBoundary>
                  </Center>
                  <OrbitControls enableZoom={true} autoRotate={helmetRotate} autoRotateSpeed={1.8} maxDistance={6} minDistance={1.8} />
                </Suspense>
              </Canvas>

              {/* Floating Bottom Navigation HUD Advice */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-950/90 border border-slate-800/80 px-4 py-1.5 rounded-lg text-center backdrop-blur-sm pointer-events-none z-20">
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">
                  ◀ Drag Left Mouse to orbit | Scroll Wheel to zoom grid camera | Drag Right mouse to pan viewport ▶
                </span>
              </div>
            </div>

            {/* Floating Control Drawers (Framer Motion slides) */}
            {/* Floating Left Sidebar Panel */}
            <div className="absolute left-6 top-24 bottom-6 w-80 bg-slate-950/90 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between overflow-y-auto z-20 pointer-events-auto shadow-2xl [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="space-y-6">
                <div className="border-b border-slate-800/60 pb-3 flex items-center justify-between">
                  <h3 className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-cyan-400" />
                    DECOMPOSITION SLATE
                  </h3>
                  <span className="text-[8.5px] font-mono text-slate-500 font-bold uppercase">SEC_A</span>
                </div>

                {/* Exploded Slider Controls */}
                <div className="space-y-3 p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl">
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                    <span>Lattice Explosion Factor</span>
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
                      if (val === 0) addTelemetry("Mesh assembled to zero displacement.");
                      else if (val > 0 && explodedFactor === 0) addTelemetry("Initiated custom radial-mapped part explosion.");
                    }}
                    className="w-full accent-cyan-400 bg-slate-950 h-1.5 rounded-lg appearance-none cursor-pointer border border-slate-800"
                  />

                  <div className="grid grid-cols-3 gap-1 pt-1">
                    <button 
                      onClick={() => { setExplodedFactor(0); addTelemetry("Set assembly to 0%."); }}
                      className={`text-[8.5px] font-mono border py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 0 ? "bg-cyan-950/50 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/60 text-slate-500"}`}
                    >
                      Assembled
                    </button>
                    <button 
                      onClick={() => { setExplodedFactor(0.45); addTelemetry("Set part decomposition to 45%."); }}
                      className={`text-[8.5px] font-mono border py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 0.45 ? "bg-cyan-950/50 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/60 text-slate-500"}`}
                    >
                      Mid-Explode
                    </button>
                    <button 
                      onClick={() => { setExplodedFactor(1.0); addTelemetry("Set maximum explosion dispersion."); }}
                      className={`text-[8.5px] font-mono border py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 1.0 ? "bg-cyan-950/50 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/60 text-slate-500"}`}
                    >
                      Exploded
                    </button>
                  </div>
                </div>

                {/* Sub-Part Checklist */}
                <div className="space-y-3">
                  <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-widest border-l-2 border-cyan-500 pl-2">
                    Mesh Component Isolator
                  </span>

                  <div className="space-y-1.5 text-[10px] font-mono">
                    <button
                      onClick={() => { setShowVisor(!showVisor); addTelemetry(`Ocular Visor frame toggled: ${!showVisor ? "SHOW" : "HIDE"}`); }}
                      className={`w-full p-2 rounded-lg border text-left flex justify-between items-center transition-all ${showVisor ? "bg-slate-900/50 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                    >
                      <span>1. Ocular Visor Frame</span>
                      {showVisor ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => { setShowDome(!showDome); addTelemetry(`Dome casing toggled: ${!showDome ? "SHOW" : "HIDE"}`); }}
                      className={`w-full p-2 rounded-lg border text-left flex justify-between items-center transition-all ${showDome ? "bg-slate-900/50 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                    >
                      <span>2. Dome Shell Casing</span>
                      {showDome ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => { setShowFilters(!showFilters); addTelemetry(`Cheek filters toggled: ${!showFilters ? "SHOW" : "HIDE"}`); }}
                      className={`w-full p-2 rounded-lg border text-left flex justify-between items-center transition-all ${showFilters ? "bg-slate-900/50 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                    >
                      <span>3. Cheek Air Filters</span>
                      {showFilters ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => { setShowComms(!showComms); addTelemetry(`Comms antennas toggled: ${!showComms ? "SHOW" : "HIDE"}`); }}
                      className={`w-full p-2 rounded-lg border text-left flex justify-between items-center transition-all ${showComms ? "bg-slate-900/50 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                    >
                      <span>4. Side Comms Antennas</span>
                      {showComms ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => { setShowCollar(!showCollar); addTelemetry(`Neck collar toggled: ${!showCollar ? "SHOW" : "HIDE"}`); }}
                      className={`w-full p-2 rounded-lg border text-left flex justify-between items-center transition-all ${showCollar ? "bg-slate-900/50 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                    >
                      <span>5. Bottom Collar Harness</span>
                      {showCollar ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Reset view configurations quickly */}
              <button
                onClick={() => {
                  setShowVisor(true);
                  setShowDome(true);
                  setShowFilters(true);
                  setShowComms(true);
                  setShowCollar(true);
                  setExplodedFactor(0);
                  setHelmetRotate(true);
                  addTelemetry("Restored baseline assembly state.");
                }}
                className="w-full text-center py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-xl text-[10px] font-mono font-bold text-slate-400 hover:text-white transition-all uppercase flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3 h-3" />
                RESTORE ASSEMBLY BASE
              </button>
            </div>

            {/* Floating Right Sidebar Panel */}
            <div className="absolute right-6 top-24 bottom-6 w-80 bg-slate-950/90 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between overflow-y-auto z-20 pointer-events-auto shadow-2xl [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="space-y-6">
                <div className="border-b border-slate-800/60 pb-3 flex items-center justify-between">
                  <h3 className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase flex items-center gap-1.5">
                    <Palette className="w-4 h-4" />
                    COSMIC MATERIAL SHADER
                  </h3>
                  <span className="text-[8.5px] font-mono text-slate-500 font-bold uppercase">SEC_B</span>
                </div>

                {/* Composites Preset Selector */}
                <div className="space-y-2">
                  <span className="block text-[9.5px] font-mono text-slate-500 uppercase tracking-widest">
                    Preloaded Composition Presets
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "MAT_NeuralCarbon", label: "Neural Carbon", hex: "#0c101d" },
                      { id: "MAT_HologramPrism", label: "Void Prism", hex: "#1c0d2a" },
                      { id: "MAT_DesertPlastoid", label: "Ash Sands", hex: "#3b2210" },
                      { id: "MAT_HyperionGold", label: "Solar Gold", hex: "#35220c" }
                    ].map((composite) => (
                      <button
                        key={composite.id}
                        onClick={() => {
                          if (composite.id === "MAT_NeuralCarbon") {
                            setHelmetColor("#0a0c12");
                            setHelmetMetalness(0.95);
                            setHelmetRoughness(0.12);
                            addTelemetry("Applied Composite Preset: Neural Carbon.");
                          } else if (composite.id === "MAT_HologramPrism") {
                            setHelmetColor("#1a102b");
                            setHelmetMetalness(0.7);
                            setHelmetRoughness(0.35);
                            addTelemetry("Applied Composite Preset: Hologram Void Prism.");
                          } else if (composite.id === "MAT_DesertPlastoid") {
                            setHelmetColor("#3e2612");
                            setHelmetMetalness(0.2);
                            setHelmetRoughness(0.65);
                            addTelemetry("Applied Composite Preset: Desert Tactical Plastoid.");
                          } else if (composite.id === "MAT_HyperionGold") {
                            setHelmetColor("#382307");
                            setHelmetMetalness(0.85);
                            setHelmetRoughness(0.18);
                            addTelemetry("Applied Composite Preset: Electroplated Solar Gold.");
                          }
                        }}
                        className="p-1.5 bg-slate-900 border border-slate-850 hover:border-slate-700 hover:bg-slate-950 text-left rounded-lg flex items-center gap-2 transition-all"
                      >
                        <div className="w-3 h-3 rounded-full border border-slate-700 shrink-0" style={{ backgroundColor: composite.hex }} />
                        <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wide truncate">{composite.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fine-Tuning controls */}
                <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-3.5">
                  <div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-1">
                      <span>Base Alloy Hex Color</span>
                      <span className="text-slate-300 font-bold">{helmetColor}</span>
                    </div>
                    <div className="flex gap-2 items-center">
                      <input
                        type="color"
                        value={helmetColor}
                        onChange={(e) => {
                          setHelmetColor(e.target.value);
                          addTelemetry(`Alloy base tint manual modified: ${e.target.value}`);
                        }}
                        className="w-7 h-7 rounded border border-slate-800 bg-transparent cursor-pointer overflow-hidden p-0"
                      />
                      <input
                        type="text"
                        value={helmetColor}
                        onChange={(e) => setHelmetColor(e.target.value)}
                        className="flex-1 bg-slate-950 border border-slate-800 text-[10px] text-slate-300 px-2 py-1 rounded font-mono uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-0.5">
                      <span>Metallic Level</span>
                      <span className="text-slate-300 font-bold">{helmetMetalness}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={helmetMetalness}
                      onChange={(e) => setHelmetMetalness(Number(e.target.value))}
                      className="w-full accent-cyan-400 bg-slate-950 h-1 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-0.5">
                      <span>Micro-Surface Roughness</span>
                      <span className="text-slate-300 font-bold">{helmetRoughness}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={helmetRoughness}
                      onChange={(e) => setHelmetRoughness(Number(e.target.value))}
                      className="w-full accent-cyan-400 bg-slate-950 h-1 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-1">
                      <span>Visor & Sensor Emissive Glow</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { label: "Cyan", hex: "#06b6d4" },
                        { label: "Pink", hex: "#ec4899" },
                        { label: "Amber", hex: "#fbbf24" },
                        { label: "Emerald", hex: "#10b981" }
                      ].map((el) => (
                        <button
                          key={el.label}
                          onClick={() => {
                            setHelmetEmissiveColor(el.hex);
                            addTelemetry(`Emissive visor light adjusted to: ${el.label}`);
                          }}
                          className={`text-[8.5px] font-mono border py-1 rounded transition-all uppercase tracking-wide ${helmetEmissiveColor === el.hex ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-400 font-bold" : "bg-slate-950/40 border-slate-800 text-slate-500 hover:text-slate-400"}`}
                        >
                          {el.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-0.5">
                      <span>Emissive Lumens Output</span>
                      <span className="text-slate-300 font-bold">{helmetEmissiveIntensity.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="3.5"
                      step="0.1"
                      value={helmetEmissiveIntensity}
                      onChange={(e) => setHelmetEmissiveIntensity(Number(e.target.value))}
                      className="w-full accent-cyan-400 bg-slate-950 h-1 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Live telemetry feedback log */}
              <div className="mt-4 p-3 rounded-xl bg-slate-900/60 border border-slate-800/60 flex flex-col gap-1.5 h-36 overflow-hidden">
                <div className="text-[8.5px] font-mono text-slate-500 uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-900 pb-1.5">
                  <Terminal className="w-3 h-3 text-cyan-400" />
                  REAL-TIME LAB MONITOR LOGS
                </div>
                <div className="flex-1 overflow-y-auto font-mono text-[8.5px] text-cyan-400/85 space-y-1.5 pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {telemetryLog.map((log, i) => (
                    <div key={i} className="flex gap-1.5 items-start">
                      <span className="text-slate-600shrink-0">▶</span>
                      <p className="leading-relaxed break-all whitespace-pre-wrap">{log}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Standard View with Tab Header Strip */}
      <div className="border-b border-slate-800/60 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-mono font-bold tracking-wider text-slate-100 flex items-center gap-1.5 uppercase">
            <Activity className="w-4 h-4 text-indigo-400 animate-pulse" />
            Sirens of the Deep — Pilot Cognitive Core
          </h2>
          <p className="text-[11px] text-slate-400 font-sans mt-0.5">
            Synchronize pilot psychological parameters and inspect tactical helmet structures cleanly inside the construction suite.
          </p>
        </div>

        {/* Tab Selector controls */}
        <div className="flex bg-slate-950/80 p-1 border border-slate-800/80 rounded-xl gap-1.5 font-mono text-xs shadow-inner shrink-0 self-stretch sm:self-auto">
          <button
            onClick={() => setActiveSubTab('explorer')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${activeSubTab === 'explorer' ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow" : "text-slate-500 hover:text-slate-300"}`}
          >
            <Cpu className="w-3.5 h-3.5" />
            TACTICAL HELMET EXPLORER
          </button>
          <button
            onClick={() => setActiveSubTab('analyzer')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${activeSubTab === 'analyzer' ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow" : "text-slate-500 hover:text-slate-300"}`}
          >
            <Compass className="w-3.5 h-3.5" />
            PSYCHOLOGICAL COGNITION CORE
          </button>
        </div>
      </div>

      {activeSubTab === 'explorer' ? (
        /* HELMET EXPLORER MODULE (Default highly focused 3D display) */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-fadeIn">
          
          {/* Left 8 Cols: Interactive GLTF Canvas port */}
          <div className="xl:col-span-8 space-y-6">
            <div className="bg-[#040811]/90 border border-slate-800/80 rounded-2xl overflow-hidden relative shadow-2xl h-[560px] flex flex-col justify-between backdrop-blur-sm">
              
              {/* Overlay header controls */}
              <div className="p-4 bg-slate-950/80 border-b border-slate-900 flex justify-between items-center z-10 font-mono text-[10px]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span className="text-slate-300 uppercase tracking-widest font-bold">LATTICE MODEL: public/models/hmi-head-node-a.glb</span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setHelmetRotate(!helmetRotate)}
                    className={`px-2 py-1 border rounded font-mono text-[9px] transition-all flex items-center gap-1 ${helmetRotate ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-400 font-bold" : "bg-slate-950 border-slate-800 text-slate-500"}`}
                  >
                    <RefreshCw className={`w-3 h-3 ${helmetRotate ? "animate-spin" : ""}`} style={{ animationDuration: "12s" }} />
                    {helmetRotate ? "AUTO_ROTATE" : "ROTATE_OFF"}
                  </button>
                  <span className="text-slate-500 hidden sm:inline">FORMAT: MULTI-PART GLTF</span>
                </div>
              </div>

              {/* R3F WebGL Viewer Canvas */}
              <div className="flex-1 w-full bg-dot-grid relative">
                <Canvas shadows camera={{ position: [0, 0, 4.0], fov: 45 }}>
                  <ambientLight intensity={helmetRotate ? 0.4 : 0.6} />
                  <pointLight position={[5, 8, 5]} intensity={1.8} castShadow />
                  <pointLight position={[-5, -4, -5]} intensity={0.6} />
                  <directionalLight position={[0, 4, 3]} intensity={1.2} />
                  
                  <Suspense fallback={null}>
                    <Stars radius={100} depth={50} count={600} factor={3} saturation={0.5} fade speed={1.0} />
                    <Center>
                      <ModelErrorBoundary fallback={
                        <ProceduralHelmetFallback
                          explodedFactor={explodedFactor}
                          customColor={helmetColor}
                          customMetalness={helmetMetalness}
                          customRoughness={helmetRoughness}
                          customEmissiveIntensity={helmetEmissiveIntensity}
                          customEmissiveColor={helmetEmissiveColor}
                          showVisor={showVisor}
                          showDome={showDome}
                          showFilters={showFilters}
                          showComms={showComms}
                          showCollar={showCollar}
                        />
                      }>
                        <GltfHelmetModel
                          explodedFactor={explodedFactor}
                          customColor={helmetColor}
                          customMetalness={helmetMetalness}
                          customRoughness={helmetRoughness}
                          customEmissiveIntensity={helmetEmissiveIntensity}
                          customEmissiveColor={helmetEmissiveColor}
                          showVisor={showVisor}
                          showDome={showDome}
                          showFilters={showFilters}
                          showComms={showComms}
                          showCollar={showCollar}
                        />
                      </ModelErrorBoundary>
                    </Center>
                    <OrbitControls enableZoom={true} autoRotate={helmetRotate} autoRotateSpeed={1.8} maxDistance={6} minDistance={1.8} />
                  </Suspense>
                </Canvas>

                {/* Floating Telemetry stats inside viewport corner */}
                <div className="absolute bottom-4 left-4 p-3 bg-slate-950/95 border border-slate-800/85 rounded-xl font-mono text-[9px] text-slate-400 space-y-1.5 z-10 shadow-xl max-w-xs backdrop-blur-sm">
                  <div className="text-slate-300 font-bold uppercase tracking-wider border-b border-slate-900 pb-1 flex items-center justify-between gap-6">
                    <span>LATTICE TELEMETRY</span>
                    <span className="text-cyan-400">SYNC_A1</span>
                  </div>
                  <div>EXPLODED_FACTOR: <span className="text-cyan-400 font-bold">{(explodedFactor * 100).toFixed(0)}%</span></div>
                  <div>MATERIAL_ID: <span className="text-slate-300 uppercase">{helmetColor}</span></div>
                  <div>REFRACT_ROUGHNESS: <span className="text-slate-300">{helmetRoughness.toFixed(2)}</span></div>
                  <div>EMISSIVE_COORDINATE: <span className="text-cyan-400 font-bold" style={{ color: helmetEmissiveColor }}>{helmetEmissiveColor}</span></div>
                </div>

                {/* Highly prominent ENTER ZEN FOCUS MODE trigger button */}
                <div className="absolute bottom-4 right-4 z-10">
                  <button
                    onClick={() => {
                      setIsZenFocus(true);
                      addTelemetry("Entered absolute Zen Focus Mode. Menus completely hidden.");
                    }}
                    className="px-4 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-[10px] font-bold rounded-xl shadow-xl transition-all duration-300 uppercase flex items-center gap-2 tracking-widest border border-cyan-400/20 shadow-cyan-500/10 animate-pulse"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    ZEN FOCUS MODE
                  </button>
                </div>
              </div>

              {/* Viewport footer panel */}
              <div className="p-3.5 bg-slate-950/80 border-t border-slate-900 flex justify-between items-center font-mono text-[9.5px]">
                <div className="flex gap-4 text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-cyan-400" />
                    Lattice Density: <span className="font-bold text-slate-200">1024³ Sparse</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                    Rotation speed: <span className="font-bold text-slate-200">1.8 rad/s</span>
                  </span>
                </div>
                <span className="text-[9px] text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded bg-emerald-500/5 uppercase font-bold tracking-widest">
                  GLTF_STREAM_STABLE
                </span>
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Exploded View Controls & Shader Modifiers */}
          <div className="xl:col-span-4 space-y-6">
            
            {/* Dedicated Decomposition controls (Exploded view) */}
            <div className="bg-[#0b101c]/80 border-2 border-cyan-500/30 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-4">
              <h3 className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase flex items-center gap-1.5 pb-2 border-b border-slate-800/80">
                <Layers className="w-4 h-4 text-cyan-400 animate-pulse" />
                Exploded decomposition
              </h3>

              <div>
                <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase mb-1.5">
                  <span className="flex items-center gap-1">Chassis Expansion Factor</span>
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
                    if (val === 0) addTelemetry("Assembled helmet components.");
                    else if (val > 0 && explodedFactor === 0) addTelemetry("Displacing helmet modular components.");
                  }}
                  className="w-full accent-cyan-400 bg-slate-950 h-2 rounded-lg appearance-none cursor-pointer border border-slate-800"
                />

                <div className="flex justify-between text-[8px] font-mono text-slate-400 mt-2">
                  <button 
                    onClick={() => { setExplodedFactor(0); addTelemetry("Set assembly factor: 0%"); }}
                    className={`hover:text-cyan-400 border px-2 py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 0 ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/80"}`}
                  >
                    Assembled
                  </button>
                  <button 
                    onClick={() => { setExplodedFactor(0.45); addTelemetry("Set assembly factor: 45%"); }}
                    className={`hover:text-cyan-400 border px-2 py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 0.45 ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/80"}`}
                  >
                    Mid-Explode
                  </button>
                  <button 
                    onClick={() => { setExplodedFactor(1.0); addTelemetry("Set assembly factor: 100%"); }}
                    className={`hover:text-cyan-400 border px-2 py-1 rounded transition-all uppercase tracking-wider ${explodedFactor === 1.0 ? "bg-cyan-950/40 border-cyan-500/40 text-cyan-400 font-bold" : "border-slate-800 bg-slate-950/80"}`}
                  >
                    Exploded
                  </button>
                </div>
              </div>

              {/* Checkbox toggles */}
              <div className="p-3.5 bg-slate-950/80 border border-slate-850 rounded-lg space-y-2">
                <div className="text-[9px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1 mb-1.5">
                  <Cpu className="w-3 h-3 text-cyan-400" />
                  Active Helmet Part toggles
                </div>

                <div className="grid grid-cols-1 gap-1.5 text-[10px] font-mono text-slate-300">
                  <button
                    onClick={() => { setShowVisor(!showVisor); addTelemetry(`Ocular Visor visibility toggled: ${!showVisor ? "ON" : "OFF"}`); }}
                    className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${showVisor ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                  >
                    <span>1. Ocular Visor Glass</span>
                    {showVisor ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>

                  <button
                    onClick={() => { setShowDome(!showDome); addTelemetry(`Dome casing visibility toggled: ${!showDome ? "ON" : "OFF"}`); }}
                    className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${showDome ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                  >
                    <span>2. Dome Top Casing</span>
                    {showDome ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>

                  <button
                    onClick={() => { setShowFilters(!showFilters); addTelemetry(`Cheek filter visibility toggled: ${!showFilters ? "ON" : "OFF"}`); }}
                    className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${showFilters ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                  >
                    <span>3. Breath Air Filters</span>
                    {showFilters ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>

                  <button
                    onClick={() => { setShowComms(!showComms); addTelemetry(`Comms antennas visibility toggled: ${!showComms ? "ON" : "OFF"}`); }}
                    className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${showComms ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                  >
                    <span>4. Comms Arrays</span>
                    {showComms ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>

                  <button
                    onClick={() => { setShowCollar(!showCollar); addTelemetry(`Collar harness visibility toggled: ${!showCollar ? "ON" : "OFF"}`); }}
                    className={`p-1.5 rounded border text-left flex justify-between items-center transition-all ${showCollar ? "bg-slate-900/40 border-cyan-500/30 text-cyan-400" : "bg-slate-950 border-slate-900 text-slate-600 line-through"}`}
                  >
                    <span>5. Collar Ring Support</span>
                    {showCollar ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Color/Composition customization */}
            <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-4">
              <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase flex items-center gap-1.5 pb-2 border-b border-slate-850">
                <Palette className="w-4 h-4 text-cyan-400" />
                Composition & Materials
              </h3>

              <div className="space-y-3.5">
                <div>
                  <span className="block text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-1.5">
                    Preloaded Material Composites
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "MAT_NeuralCarbon", label: "Neural Carbon", hex: "#080c14" },
                      { id: "MAT_HologramPrism", label: "Void Prism", hex: "#1e102d" },
                      { id: "MAT_DesertPlastoid", label: "Ash Sands", hex: "#3e240c" },
                      { id: "MAT_HyperionGold", label: "Solar Gold", hex: "#3a250a" }
                    ].map((composite) => (
                      <button
                        key={composite.id}
                        onClick={() => {
                          if (composite.id === "MAT_NeuralCarbon") {
                            setHelmetColor("#0a0c12");
                            setHelmetMetalness(0.95);
                            setHelmetRoughness(0.12);
                            addTelemetry("Applied Composite: Neural Carbon.");
                          } else if (composite.id === "MAT_HologramPrism") {
                            setHelmetColor("#1a102b");
                            setHelmetMetalness(0.7);
                            setHelmetRoughness(0.35);
                            addTelemetry("Applied Composite: Hologram Void Prism.");
                          } else if (composite.id === "MAT_DesertPlastoid") {
                            setHelmetColor("#3e2612");
                            setHelmetMetalness(0.2);
                            setHelmetRoughness(0.65);
                            addTelemetry("Applied Composite: Desert Tactical Plastoid.");
                          } else if (composite.id === "MAT_HyperionGold") {
                            setHelmetColor("#382307");
                            setHelmetMetalness(0.85);
                            setHelmetRoughness(0.18);
                            addTelemetry("Applied Composite: Electroplated Solar Gold.");
                          }
                        }}
                        className="p-1.5 bg-slate-900 border border-slate-850 hover:border-slate-700 hover:bg-slate-950 text-left rounded-lg flex items-center gap-2 transition-all"
                      >
                        <div className="w-3 h-3 rounded-full border border-slate-700 shrink-0" style={{ backgroundColor: composite.hex }} />
                        <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wide truncate">{composite.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Alloy base tint picker */}
                <div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-1">
                    <span>Base Alloy Tint</span>
                    <span className="text-slate-300 font-bold">{helmetColor}</span>
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={helmetColor}
                      onChange={(e) => {
                        setHelmetColor(e.target.value);
                        addTelemetry(`Alloy manual adjust: ${e.target.value}`);
                      }}
                      className="w-7 h-7 rounded border border-slate-800 bg-transparent cursor-pointer overflow-hidden p-0"
                    />
                    <input
                      type="text"
                      value={helmetColor}
                      onChange={(e) => setHelmetColor(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 text-[9.5px] text-slate-300 px-2 py-1 rounded font-mono uppercase"
                    />
                  </div>
                </div>

                {/* Metallic slider */}
                <div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 uppercase mb-0.5">
                    <span>Metallic Factor</span>
                    <span className="text-slate-300 font-bold">{helmetMetalness}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={helmetMetalness}
                    onChange={(e) => setHelmetMetalness(Number(e.target.value))}
                    className="w-full accent-cyan-400 bg-slate-950 h-1 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Live micro logs monitor inside explorer column */}
            <div className="bg-slate-950 border border-slate-850 rounded-2xl p-4 flex flex-col gap-1.5 h-32 overflow-hidden shadow-md">
              <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-900 pb-1.5">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                TELEMETRY CONSOLE FEED
              </div>
              <div className="flex-1 overflow-y-auto font-mono text-[8px] text-cyan-400/80 space-y-1 pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {telemetryLog.map((log, i) => (
                  <div key={i} className="flex gap-1 items-start">
                    <span className="text-slate-700 select-none">▶</span>
                    <p className="leading-normal">{log}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ORIGINAL COGNITIVE PACKET GENERATOR & COMPILE LAYER MODULE */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-fadeIn">
          
          {/* Left 4 Cols: Personality Selector and Stimulus Injector */}
          <div className="xl:col-span-4 space-y-6">
            
            {/* Agent Configuration Card */}
            <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden backdrop-blur-md">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
              <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-indigo-400" />
                Pilot Identity Matrix
              </h3>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1.5">
                    Core Pilot Anchor
                  </label>
                  <select
                    value={selectedAgentId}
                    onChange={(e) => setSelectedAgentId(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800/80 rounded p-2.5 text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                  >
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} // {a.role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1.5">
                    Cognitive Attributes
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {activeAgent.traits.map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[9.5px] font-mono bg-slate-950 text-indigo-300 border border-indigo-950 px-2 py-0.5 rounded flex items-center gap-1"
                      >
                        <span className="w-1 h-1 bg-indigo-400 rounded-full" />
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1.5">
                    Baseline Sync Mood
                  </label>
                  <select
                    value={activeAgent.emotion}
                    onChange={(e) => updateAgentField("emotion", e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800/80 rounded p-2 text-slate-200 focus:outline-none focus:border-indigo-500 font-mono"
                  >
                    <option value="Calm">Calm</option>
                    <option value="Curious">Curious</option>
                    <option value="Determined">Determined</option>
                    <option value="Angry">Angry</option>
                    <option value="Fear">Fear</option>
                    <option value="Inspired">Inspired</option>
                    <option value="Conflicted">Conflicted</option>
                    <option value="Protective">Protective</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1.5">
                    Assigned Flight Protocol
                  </label>
                  <input
                    type="text"
                    value={activeAgent.activeMission}
                    onChange={(e) => updateAgentField("activeMission", e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800/80 rounded p-2 text-slate-200 focus:outline-none focus:border-indigo-500 font-sans"
                  />
                </div>
              </div>
            </div>

            {/* Stimulus Injector Card */}
            <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden backdrop-blur-md">
              <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                Perceptual Stimulator
              </h3>

              {/* Presets */}
              <div className="mb-4">
                <span className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1.5">
                  Quick-load Tactical Scenarios
                </span>
                <div className="grid grid-cols-1 gap-1">
                  {PRESET_EVENTS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => loadPresetEvent(p)}
                      className="text-left text-[10px] bg-slate-950/60 border border-slate-850 hover:border-slate-700 hover:bg-slate-950 text-slate-300 p-2 rounded transition-all truncate font-mono flex items-center justify-between"
                    >
                      <span>{p.label}</span>
                      <span className="text-[8px] text-indigo-400/60 font-bold">LOAD</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                    Active Hazard / Object Perception
                  </label>
                  <textarea
                    rows={2}
                    value={perceptionText}
                    onChange={(e) => setPerceptionText(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800/80 rounded p-2 text-slate-200 focus:outline-none focus:border-indigo-500 font-sans resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                    Memory Database Context
                  </label>
                  <textarea
                    rows={2}
                    value={memoryContext}
                    onChange={(e) => setMemoryContext(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800/80 rounded p-2 text-slate-200 focus:outline-none focus:border-indigo-500 font-sans resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                    Oracle Deep Guidance Instruction
                  </label>
                  <textarea
                    rows={1}
                    value={oracleGuidance}
                    onChange={(e) => setOracleGuidance(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800/80 rounded p-2 text-slate-200 focus:outline-none focus:border-indigo-500 font-mono resize-none"
                    placeholder="Oracle directive payload..."
                  />
                </div>
              </div>

              <button
                onClick={handleCompile}
                disabled={isCompiling}
                className="w-full mt-4 text-[10.5px] font-mono font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 animate-pulse text-indigo-200" />
                {isCompiling ? "COMPILING COGNITION..." : "COMPILE PILOT COGNITION"}
              </button>
            </div>

            {/* D3 Sync Metric Live graph */}
            <SyncMetricD3Chart data={d3History} activeEmotion={activeAgent?.emotion || activeEmotion} />

          </div>

          {/* Middle 4 Cols: Pipeline compilation and fourth-wall response console */}
          <div className="xl:col-span-4 space-y-6">
            
            {/* Real-time sync tracker */}
            <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden backdrop-blur-md flex flex-col justify-between min-h-[300px]">
              <div>
                <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4 flex items-center gap-1.5 pb-2 border-b border-slate-800/60">
                  <Activity className="w-3.5 h-3.5 text-indigo-400" />
                  Cognitive Compilation Relay
                </h3>

                {isCompiling ? (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    <div className="text-[10.5px] font-mono text-indigo-300 animate-pulse uppercase tracking-wider text-center">
                      {compilationStep}
                    </div>
                  </div>
                ) : compilationResult ? (
                  <div className="space-y-4 animate-fadeIn">
                    
                    {/* The Fourth Wall breaking dialogue box */}
                    <div className="p-3.5 bg-indigo-950/40 border border-indigo-500/30 rounded-lg relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-1 font-mono text-[8px] bg-indigo-500/10 border-l border-b border-indigo-500/20 text-indigo-400 font-bold uppercase tracking-wider">
                        Fourth Wall Intrusion
                      </div>
                      <div className="text-[9px] font-mono text-indigo-400 mb-1.5 uppercase tracking-widest flex items-center gap-1">
                        <MessageSquareCode className="w-3 h-3 text-indigo-400 animate-bounce" />
                        COGNITIVE BROADCAST FEED
                      </div>
                      <p className="text-[11px] font-mono leading-relaxed text-indigo-200 whitespace-pre-wrap">
                        {compilationResult.fourthWallMessage}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="p-3 bg-slate-950/80 border border-slate-850 rounded">
                        <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Active Intent</div>
                        <div className="text-[11px] font-mono font-bold text-slate-200 mt-1 uppercase">{compilationResult.intent}</div>
                      </div>
                      <div className="p-3 bg-slate-950/80 border border-slate-850 rounded">
                        <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Hazard Target</div>
                        <div className="text-[11px] font-mono font-bold text-slate-200 mt-1 uppercase">{compilationResult.target}</div>
                      </div>
                    </div>

                    {/* Dynamic Veo Prompt */}
                    <div className="p-3 bg-slate-950/50 border border-slate-850 rounded-lg space-y-1">
                      <div className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">Veo Cinematic Vector Prompt</div>
                      <p className="text-[10px] text-slate-400 leading-relaxed font-sans italic">
                        "A stylized high-contrast cinematography tracking the {activeAgent.role} Aegis-01. Shifting emotions into {compilationResult.emotion} as they lock onboard weapons systems towards {compilationResult.target}."
                      </p>
                    </div>

                  </div>
                ) : (
                  <div className="text-center py-24 border border-dashed border-slate-800 rounded-lg text-slate-500 text-xs font-mono">
                    RELAY OFFLINE: Invoke Compile Pilot Cognition above to establish synap-stream.
                  </div>
                )}
              </div>

              {/* ERC-1155 representation */}
              <div className="mt-4 p-3.5 rounded-lg bg-slate-950/60 border border-slate-850/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-amber-500/10 text-amber-400 border border-amber-900/40 rounded">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] font-mono font-bold text-slate-300 uppercase">
                      ERC-1155 Identity Record
                    </div>
                    <div className="text-[9px] text-slate-500 font-mono">
                      TOKEN_ID: {activeAgent.id}_NFT_METADATA
                    </div>
                  </div>
                </div>
                <span className="text-[8px] font-mono text-emerald-400 border border-emerald-900/60 bg-emerald-950/30 px-2 py-0.5 rounded tracking-widest font-bold">
                  MINTED
                </span>
              </div>
            </div>

            {/* Social Synthesis Layers (Nano Banana & ElevenLabs Speech Simulation) */}
            <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden backdrop-blur-md">
              <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-4 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
                Consciousness Layer Sync
              </h3>

              <div className="grid grid-cols-2 gap-4">
                {/* Nano Banana Node */}
                <div className="flex flex-col items-center justify-center p-3 rounded-lg bg-slate-950/80 border border-slate-850">
                  <div className="text-[8.5px] font-mono text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                    <Heart className="w-2.5 h-2.5 text-rose-400 animate-pulse" />
                    Nano Banana Node
                  </div>
                  {renderExpressivePortrait(
                    compilationResult ? compilationResult.emotion : activeEmotion
                  )}
                  <div className="text-[9px] font-mono font-bold text-slate-300 mt-2 uppercase tracking-wide">
                    STATE: {compilationResult ? compilationResult.emotion : activeEmotion}
                  </div>
                </div>

                {/* ElevenLabs Simulation */}
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-850 flex flex-col justify-between">
                  <div>
                    <div className="text-[8.5px] font-mono text-slate-500 uppercase tracking-widest mb-1.5 border-b border-slate-900 pb-1">
                      ElevenLabs Synthesizer
                    </div>
                    <p className="text-[10px] font-sans text-slate-400 italic leading-relaxed">
                      {compilationResult
                        ? `"${compilationResult.intent} directive active. Physical grid coordinates locking in immediately."`
                        : '"Synthesizer idle. Waiting for active CQL compilation..."'}
                    </p>
                  </div>

                  {compilationResult && (
                    <button
                      onClick={() => {
                        setIsSpeaking(true);
                        playEmotionalChime(compilationResult.emotion);
                        setTimeout(() => setIsSpeaking(false), 2000);
                      }}
                      disabled={isSpeaking}
                      className="w-full text-[9px] bg-slate-850 hover:bg-slate-750 text-slate-200 py-1.5 rounded flex items-center justify-center gap-1 font-mono font-bold uppercase transition-colors mt-2"
                    >
                      {isSpeaking ? (
                        <>
                          <span className="flex gap-0.5 items-end justify-center h-2 w-3">
                            <span className="w-0.5 bg-indigo-400 animate-[bounce_0.5s_infinite_alternate]" />
                            <span className="w-0.5 bg-indigo-400 animate-[bounce_0.5s_infinite_alternate_100ms]" />
                          </span>
                          RESONATING...
                        </>
                      ) : (
                        <>
                          <Play className="w-2.5 h-2.5 text-indigo-400" />
                          TEST SPEECH
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Right 4 Cols: CQL Query Packet Inspector and Verification */}
          <div className="xl:col-span-4 space-y-6">
            
            <div className="bg-[#0b101c]/80 border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden backdrop-blur-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800/60">
                  <h3 className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                    CQL Packet Query payload
                  </h3>
                  {compilationResult && (
                    <button
                      onClick={copyToClipboard}
                      className="text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1 text-[9px] font-mono uppercase font-bold"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy
                        </>
                      )}
                    </button>
                  )}
                </div>

                {compilationResult ? (
                  <div className="space-y-4">
                    {/* CQL Packet Stats Block */}
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/50 border border-slate-850 p-2.5 rounded text-[10px] font-mono">
                      <div className="flex items-center gap-1">
                        <span className="text-slate-500 uppercase tracking-widest text-[8.5px]">CONF:</span>
                        <span className={`font-bold ${
                          parsedPacket?.confidence >= 0.0 && parsedPacket?.confidence <= 1.0 
                            ? "text-indigo-400" 
                            : "text-rose-400 font-extrabold animate-pulse"
                        }`}>
                          {typeof parsedPacket?.confidence === 'number' ? parsedPacket.confidence.toFixed(2) : 'ERR'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-500 uppercase tracking-widest text-[8.5px]">PRIO:</span>
                        <span className="text-slate-300 font-semibold">{parsedPacket?.priority !== undefined ? `P-${parsedPacket.priority}` : 'ERR'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-500 uppercase tracking-widest text-[8.5px]">STATUS:</span>
                        <span className={`font-bold ${validationResult?.valid ? "text-emerald-400" : "text-rose-400 animate-pulse"}`}>
                          {validationResult?.valid ? "SECURE" : "CORRUPT"}
                        </span>
                      </div>
                    </div>

                    <div className="relative">
                      <textarea
                        value={cqlPacketJsonString}
                        onChange={(e) => setCqlPacketJsonString(e.target.value)}
                        className="w-full h-[180px] text-[10px] bg-slate-950 p-3 rounded border border-slate-850 text-slate-300 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500/50 resize-none leading-relaxed"
                        placeholder="CQL Contract Payload JSON structure..."
                      />
                      <div className={`absolute top-2 right-2 text-[8px] border px-1.5 py-0.5 rounded font-mono uppercase tracking-widest font-extrabold ${
                        validationResult?.valid 
                          ? "bg-emerald-950/80 text-emerald-400 border-emerald-900/60" 
                          : "bg-rose-950/80 text-rose-400 border-rose-900/60 animate-pulse"
                      }`}>
                        {validationResult?.valid ? "VERIFIED" : "VIOLATION"}
                      </div>
                    </div>

                    {/* Real-time schema feedback log */}
                    <div className="p-3 bg-slate-950/90 border border-slate-850 rounded-lg">
                      <div className="text-[8.5px] font-mono text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${validationResult?.valid ? "bg-emerald-500" : "bg-rose-500"}`} />
                        Structural Verification Log
                      </div>

                      <div className="space-y-1.5 max-h-[100px] overflow-y-auto pr-1">
                        {validationResult?.valid && (
                          <div className="text-[9.5px] font-mono text-emerald-400 flex items-start gap-1">
                            <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                            <span>All structural constraints validated. Zero packet leaks.</span>
                          </div>
                        )}

                        {validationResult?.errors.map((err, i) => (
                          <div key={`err-${i}`} className="text-[9.5px] font-mono text-rose-400 flex items-start gap-1 bg-rose-950/10 border border-rose-950/20 p-1 rounded">
                            <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0 mt-0.5" />
                            <span>[VIOLATION] {err}</span>
                          </div>
                        ))}

                        {validationResult?.warnings.map((warn, i) => (
                          <div key={`warn-${i}`} className="text-[9.5px] font-mono text-amber-400 flex items-start gap-1 bg-amber-950/10 border border-amber-950/20 p-1 rounded">
                            <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                            <span>[WARNING] {warn}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Smart Repair Trigger */}
                    <div className={`p-3 bg-slate-950/80 border rounded-lg space-y-2.5 transition-all duration-300 ${
                      !validationResult?.valid 
                        ? "border-amber-500/40 shadow-md" 
                        : "border-slate-850"
                    }`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] font-mono text-slate-300 uppercase tracking-widest flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" />
                          Lattice Repair Core
                        </span>
                        <button
                          onClick={handleSmartRepair}
                          className={`text-[9px] font-mono font-bold px-2 py-1 rounded transition-all flex items-center gap-1 ${
                            !validationResult?.valid
                              ? "bg-amber-500 hover:bg-amber-400 text-black font-extrabold"
                              : "bg-slate-800 hover:bg-slate-750 text-slate-300"
                          }`}
                        >
                          REPAIR PACKET
                        </button>
                      </div>

                      {showRepairFeedback && (
                        <div className="text-[9px] font-mono space-y-1 bg-slate-950 p-2 rounded border border-slate-900 animate-fadeIn max-h-[80px] overflow-y-auto">
                          <div className="text-slate-500 uppercase text-[8px] mb-1">Applied Patch Log:</div>
                          {repairLog.map((fix, idx) => (
                            <div key={`fix-${idx}`} className="flex items-start gap-1 text-amber-400">
                              <span>✦</span>
                              <span>{fix}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Manual trigger inject actions */}
                    <div className="space-y-1.5 pt-1">
                      <span className="block text-[8px] font-mono text-slate-500 uppercase tracking-wider">
                        Fuzzing/Inject Testing Anomalies
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => triggerViolation("confidence")}
                          className="text-left text-[9px] bg-slate-950/50 border border-slate-850 hover:border-slate-700 text-slate-400 hover:text-slate-200 p-1 rounded font-mono"
                        >
                          ⚠ Set Conf 1.95
                        </button>
                        <button
                          onClick={() => triggerViolation("emotion")}
                          className="text-left text-[9px] bg-slate-950/50 border border-slate-850 hover:border-slate-700 text-slate-400 hover:text-slate-200 p-1 rounded font-mono"
                        >
                          ⚠ Set Bad Emotion
                        </button>
                        <button
                          onClick={() => triggerViolation("remove_priority")}
                          className="text-left text-[9px] bg-slate-950/50 border border-slate-850 hover:border-slate-700 text-slate-400 hover:text-slate-200 p-1 rounded font-mono"
                        >
                          ⚠ Remove Priority
                        </button>
                        <button
                          onClick={() => triggerViolation("reset")}
                          className="text-left text-[9px] bg-indigo-950/40 border border-indigo-900/50 hover:border-indigo-700 text-indigo-300 p-1 rounded font-mono font-bold"
                        >
                          ↺ Reset to Valid
                        </button>
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="text-center py-24 border border-dashed border-slate-800 rounded-lg text-slate-500 text-xs font-mono">
                    Payload analyzer offline.
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
