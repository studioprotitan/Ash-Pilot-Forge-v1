export interface SDFParams {
  sphereRadius: number;
  boxWidth: number;
  blendSmoothness: number;
  surfaceThreshold: number;
}

export interface DeformationParams {
  twist: number;
  bend: number;
  inflate: number;
  noiseFreq: number;
  noiseAmp: number;
}

export interface PartMaterial {
  color: string;
  metalness: number;
  roughness: number;
  emissive: string;
  emissiveIntensity: number;
}

export interface ForgePart {
  id: string;
  name: string;
  active: boolean;
  type: 'base' | 'visor' | 'neck' | 'filter' | 'antenna';
  position: [number, number, number];
  scale: [number, number, number];
  material: PartMaterial;
  mirror?: boolean;
}

export interface GenerationState {
  prompt: string;
  resolution: 16 | 64 | 256 | 1024;
  status: 'idle' | 'generating' | 'reconstructing' | 'completed' | 'error';
  backstory: string;
  pilotStats: {
    syncSpeed: number; // in MHz or %
    thermalResistance: number; // in Celsius or %
    radiationFilter: number; // in %
    neuralLoad: number; // in %
  };
  reconstructionStep: number; // 0 to 100%
  sparseDensity: number; // percentage of active voxels in the sparse grid
  recommendations?: string[];
}

export interface ConvergencePoint {
  iteration: number;
  sdfError: number;
  meshDensity: number;
  syncRatio: number;
}

export interface FaceMeshConfig {
  polycount: number;
  topology: string;
  uvLayout: string;
  rigReady: boolean;
  textureResolution: string;
  gender: 'female' | 'male';
}

export interface BlendshapeState {
  browDownLeft: number;
  browDownRight: number;
  browInnerUp: number;
  browOuterUpLeft: number;
  browOuterUpRight: number;
  eyesBlinkLeft: number;
  eyesBlinkRight: number;
  eyesLookDownLeft: number;
  cheekPuff: number;
  jawOpen: number;
  mouthSmile: number;
  mouthFrown: number;
}

export interface HMIPanelState {
  connectionStatus: 'CONNECTED' | 'UNCONNECTED';
  headAsset: string;
  status: string;
  voice: string;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  traits: string[];
  emotion: string;
  memoryContext: string;
  activeMission: string;
  avatarSeed: string;
  color: string;
}

export interface PresetEvent {
  id: string;
  label: string;
  eventText: string;
  defaultMemory: string;
  defaultOracle?: string;
}

export interface CognitiveAnalysis {
  emotion: string;
  intent: string;
  confidence: number;
  priority: number;
  target: string;
  context: Record<string, any>;
  cqlPacket: any;
}

export interface EnvironmentLighting {
  ambientIntensity: number;
  dirIntensity: number;
  dirColor: string;
  dirPosition: [number, number, number];
  pointColor: string;
  pointIntensity: number;
}

export interface ForgeConfigProfile {
  id: string;
  name: string;
  timestamp: string;
  parts: ForgePart[];
  sdfParams?: SDFParams;
  deformationParams?: DeformationParams;
}


