import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Play, Pause, Compass, Zap, Flame, Eye, Sparkles, Activity, Cpu, ShieldAlert, Radio, Box } from 'lucide-react';
import { motion } from 'motion/react';
import Hero3DModel from './Hero3DModel';

interface HeroLandingPageProps {
  onEnter: () => void;
}

// Particle class for Ash & Embers
class Particle {
  x: number = 0;
  y: number = 0;
  size: number = 0;
  speedX: number = 0;
  speedY: number = 0;
  opacity: number = 0;
  color: string = '';
  type: 'ember' | 'ash' = 'ember';
  swaySpeed: number = 0;
  swayOffset: number = 0;

  constructor(width: number, height: number, theme: string) {
    this.reset(width, height, theme, true);
  }

  reset(width: number, height: number, theme: string, initial = false) {
    this.x = Math.random() * width;
    this.y = initial ? Math.random() * height : height + 10;
    this.type = Math.random() > 0.4 ? 'ember' : 'ash';
    this.size = this.type === 'ember' ? Math.random() * 3 + 1 : Math.random() * 4 + 2;
    this.speedY = -(Math.random() * 1.5 + 0.5);
    this.speedX = Math.random() * 1.2 - 0.6;
    this.opacity = Math.random() * 0.7 + 0.3;
    this.swaySpeed = Math.random() * 0.02 + 0.01;
    this.swayOffset = Math.random() * Math.PI * 2;

    if (this.type === 'ember') {
      if (theme === 'Cinder-Vanguard') {
        this.color = `hsla(${Math.random() * 20 + 5}, 100%, 60%, ${this.opacity})`;
      } else if (theme === 'Ember-Seeker') {
        this.color = `hsla(${Math.random() * 15 + 35}, 100%, 60%, ${this.opacity})`;
      } else {
        // Soot Stalker
        this.color = `hsla(${Math.random() * 30 + 155}, 100%, 55%, ${this.opacity})`;
      }
    } else {
      // Gray ash
      this.color = `rgba(${Math.floor(Math.random() * 40 + 90)}, ${Math.floor(Math.random() * 40 + 90)}, ${Math.floor(Math.random() * 40 + 90)}, ${this.opacity * 0.6})`;
    }
  }

  update(width: number, height: number, mouse: { x: number; y: number; radius: number }, theme: string) {
    this.y += this.speedY;
    this.swayOffset += this.swaySpeed;
    this.x += this.speedX + Math.sin(this.swayOffset) * 0.2;

    // React to mouse
    if (mouse.x !== -1 && mouse.y !== -1) {
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < mouse.radius) {
        const force = (mouse.radius - distance) / mouse.radius;
        this.x += (dx / distance) * force * 3;
        this.y += (dy / distance) * force * 3;
      }
    }

    // Wrap-around or reset
    if (this.y < -10 || this.x < -10 || this.x > width + 10) {
      this.reset(width, height, theme, false);
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    if (this.type === 'ember') {
      ctx.shadowBlur = this.size * 2;
      ctx.shadowColor = this.color;
    } else {
      ctx.shadowBlur = 0;
    }
    ctx.fill();
  }
}

// Tactical Faction Definitions
const FACTIONS = [
  {
    id: 'Cinder-Vanguard',
    name: 'Cinder Vanguard',
    icon: Flame,
    colorClass: 'text-rose-500 border-rose-500/30 bg-rose-950/20 shadow-rose-500/5',
    accentColor: '#f43f5e',
    ambientGlow: 'rgba(244, 63, 94, 0.15)',
    description: 'Frontline heavy assault & armor-smiths of the Scorched Basin. Optimizes core chassis thermal boundaries and structural integrity.',
    syncSpeed: 84,
    thermalLoad: 1980,
    radiationFilter: 99.1,
    diagnosticLog: 'CINDER_CORE: Overclocked thermal reservoirs online. Struct mesh density stabilized at 850MPa.'
  },
  {
    id: 'Ember-Seeker',
    name: 'Ember Seeker',
    icon: Sparkles,
    colorClass: 'text-amber-400 border-amber-500/30 bg-amber-950/20 shadow-amber-500/5',
    accentColor: '#fbbf24',
    ambientGlow: 'rgba(251, 191, 36, 0.15)',
    description: 'Recon scouts tracing ancient dense sparse vectors and latent neural clusters. Excels in real-time neural coupling and spatial warping.',
    syncSpeed: 98,
    thermalLoad: 1420,
    radiationFilter: 96.5,
    diagnosticLog: 'EMBER_CORE: Synaptic links mapped across all latent dimensions. Neural band bandwidth peaks at 420 Gb/s.'
  },
  {
    id: 'Soot-Stalker',
    name: 'Soot Stalker',
    icon: Eye,
    colorClass: 'text-cyan-400 border-cyan-500/30 bg-cyan-950/20 shadow-cyan-500/5',
    accentColor: '#22d3ee',
    ambientGlow: 'rgba(34, 211, 238, 0.15)',
    description: 'Infiltration and electronic warfare operations within radioactive ash clouds. Features hyper-sensitive optic shields and low latent emission signatures.',
    syncSpeed: 91,
    thermalLoad: 1100,
    radiationFilter: 99.8,
    diagnosticLog: 'SOOT_CORE: EM shielding enabled. Active stealth index: 99.85%. Thermal emission suppressed below 2K.'
  }
];

export default function HeroLandingPage({ onEnter }: HeroLandingPageProps) {
  const [activeFaction, setActiveFaction] = useState(FACTIONS[0]);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [syncRate, setSyncRate] = useState(50);
  const [calibrating, setCalibrating] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [logs, setLogs] = useState<string[]>([
    '>> NEURAL_LINK: PENDING INITIATION...',
    '>> SYSTEM: GLB model depth-3D-ash-cuirass-purple-a.glb moved to public/models/...',
    '>> SUITE: Genesis Verse VAE Core initialized.',
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioTimerRef = useRef<NodeJS.Timeout | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const visualizerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Particle simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    const particles: Particle[] = [];
    for (let i = 0; i < 60; i++) {
      particles.push(new Particle(width, height, activeFaction.id));
    }

    const mouse = { x: -1, y: -1, radius: 100 };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    const handleMouseLeave = () => {
      mouse.x = -1;
      mouse.y = -1;
    };

    const handleResize = () => {
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        p.update(width, height, mouse, activeFaction.id);
        p.draw(ctx);
      });
      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [activeFaction]);

  // Audio Synth Engine (Thematic Hero Music)
  const toggleMusic = () => {
    if (musicPlaying) {
      stopThematicMusic();
    } else {
      startThematicMusic();
    }
  };

  const startThematicMusic = () => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Analyser for visuals
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      // Master Gain
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.08, ctx.currentTime);
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);
      gainNodeRef.current = masterGain;

      setMusicPlaying(true);
      setLogs((prev) => [...prev, '>> AUDIO: Synthesizer loop engaged. Atmospheric Hero Music ON.']);

      // Synth Loop variables
      let noteIndex = 0;
      // Synthesize sci-fi cyberpunk chord patterns
      const chordProgressions = {
        'Cinder-Vanguard': [
          [55, 110, 165], // D (Aggressive, low)
          [65, 130, 195], // F
          [58, 116, 174], // A#
          [49, 98, 147]   // G
        ],
        'Ember-Seeker': [
          [73, 146, 220], // E (Hypnotic, wide)
          [87, 174, 261], // G
          [73, 146, 220], // E
          [98, 196, 294]   // B
        ],
        'Soot-Stalker': [
          [62, 124, 186], // C (Deep sub-pulse)
          [78, 156, 234], // Eb
          [82, 164, 246], // F
          [69, 138, 207]   // D
        ]
      };

      const playChord = () => {
        if (!musicPlaying && !gainNodeRef.current) return;
        const currentProgression = chordProgressions[activeFaction.id as keyof typeof chordProgressions] || chordProgressions['Cinder-Vanguard'];
        const chord = currentProgression[noteIndex % currentProgression.length];

        // Trigger notes
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();

          osc.type = idx === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq, ctx.currentTime);

          // Add a tiny bit of frequency slide for retro sci-fi glide effect
          osc.frequency.exponentialRampToValueAtTime(freq * 1.01, ctx.currentTime + 1.8);

          oscGain.gain.setValueAtTime(0, ctx.currentTime);
          oscGain.gain.linearRampToValueAtTime(idx === 0 ? 0.35 : 0.2, ctx.currentTime + 0.3);
          oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.9);

          osc.connect(oscGain);
          oscGain.connect(masterGain);

          osc.start();
          osc.stop(ctx.currentTime + 2.0);
        });

        // Soft filter pluck lead
        const leadOsc = ctx.createOscillator();
        const leadGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        leadOsc.type = 'sine';
        // Pluck a fifth or octave of the base frequency
        const leadFreq = chord[1] * 2;
        leadOsc.frequency.setValueAtTime(leadFreq, ctx.currentTime);
        leadOsc.frequency.linearRampToValueAtTime(leadFreq * 1.5, ctx.currentTime + 0.5);

        filter.type = 'lowpass';
        filter.Q.setValueAtTime(5, ctx.currentTime);
        filter.frequency.setValueAtTime(300, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(1500, ctx.currentTime + 0.3);

        leadGain.gain.setValueAtTime(0, ctx.currentTime);
        leadGain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.1);
        leadGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);

        leadOsc.connect(filter);
        filter.connect(leadGain);
        leadGain.connect(masterGain);

        leadOsc.start();
        leadOsc.stop(ctx.currentTime + 0.9);

        noteIndex++;
        audioTimerRef.current = setTimeout(playChord, 2000);
      };

      playChord();
    } catch (error) {
      console.error('Failed to play Web Audio synth:', error);
    }
  };

  const stopThematicMusic = () => {
    setMusicPlaying(false);
    if (audioTimerRef.current) {
      clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (gainNodeRef.current) {
      try {
        gainNodeRef.current.disconnect();
      } catch (e) {}
      gainNodeRef.current = null;
    }
    setLogs((prev) => [...prev, '>> AUDIO: Synthesizer loop paused. Atmospherics muted.']);
  };

  // Render Neon Audio Visualizer Wave
  useEffect(() => {
    let animId: number;
    const canvas = visualizerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = (canvas.width = 180);
    const height = (canvas.height = 36);

    const drawVisual = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = activeFaction.accentColor;

      const bufferLength = analyserRef.current ? analyserRef.current.frequencyBinCount : 32;
      const dataArray = new Uint8Array(bufferLength);

      if (analyserRef.current && musicPlaying) {
        analyserRef.current.getByteTimeDomainData(dataArray);
      } else {
        // Fallback flat-line with subtle random vibration
        for (let i = 0; i < bufferLength; i++) {
          dataArray[i] = 128 + Math.sin(Date.now() * 0.003 + i * 0.3) * 3;
        }
      }

      const sliceWidth = width / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * height) / 2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }

      ctx.lineTo(width, height / 2);
      ctx.stroke();

      animId = requestAnimationFrame(drawVisual);
    };

    drawVisual();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [musicPlaying, activeFaction]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      if (audioTimerRef.current) {
        clearTimeout(audioTimerRef.current);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  // Neural Calibration Trigger
  const runCalibration = () => {
    setCalibrating(true);
    setLogs((prev) => [...prev, '>> PILOT: Initiating full neural feedback sweep...']);
    let current = 50;
    const interval = setInterval(() => {
      current += Math.floor(Math.random() * 8) + 1;
      if (current >= activeFaction.syncSpeed) {
        current = activeFaction.syncSpeed;
        clearInterval(interval);
        setCalibrating(false);
        setLogs((prev) => [
          ...prev,
          `>> NEURAL_CALIBRATION: Match optimized at ${activeFaction.syncSpeed}% Sync Speed!`,
          `>> ${activeFaction.diagnosticLog}`,
        ]);
      }
      setSyncRate(current);
    }, 120);
  };

  return (
    <div className="relative w-full h-[calc(100vh-130px)] lg:h-[calc(100vh-140px)] bg-slate-950/70 border border-slate-800/80 rounded-2xl overflow-hidden shadow-2xl flex flex-col lg:flex-row">
      
      {/* Background Interactive Particles canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-auto z-0" />

      {/* Decorative scanning line grid */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,rgba(6,9,22,0.4),rgba(3,5,12,0.9))] z-10" />

      {/* Left Column: Sci-fi tactical status, Music selector & calibrator (12 cols grid equivalent) */}
      <div className="flex-1 p-6 md:p-8 flex flex-col justify-between z-20 relative overflow-y-auto max-h-full scrollbar-thin">
        
        {/* Title Block */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] font-mono tracking-widest text-cyan-400/80 uppercase font-bold">Neural link interface initialized</span>
          </div>

          <h2 className="text-3xl md:text-5xl font-display font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-500 bg-clip-text text-transparent leading-none">
            Genesis Verse: <span className="text-cyan-400 font-mono font-bold text-2xl md:text-4xl">ASH_PILOT</span>
          </h2>
          <p className="text-sm font-mono text-slate-400 mt-2 max-w-lg leading-relaxed">
            Genesis Verse VAE reconstruction engine & neural calibration cockpit for atmospheric pilot gears. Combine voxel structures with 3D signed distance sculpting.
          </p>
        </div>

        {/* Interactive Faction selector */}
        <div className="my-6">
          <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block mb-2.5 font-bold">
            Align Neural Faction Signature
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {FACTIONS.map((fac) => {
              const FacIcon = fac.icon;
              const isActive = activeFaction.id === fac.id;
              return (
                <button
                  key={fac.id}
                  onClick={() => {
                    setActiveFaction(fac);
                    setLogs((prev) => [...prev, `>> FACTION: Aligned neural link parameters to [${fac.name}].`]);
                    if (musicPlaying) {
                      // Restart loop with new chord parameter
                      stopThematicMusic();
                      setTimeout(() => startThematicMusic(), 100);
                    }
                  }}
                  className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden group ${
                    isActive
                      ? `border-cyan-400 bg-cyan-950/10 text-white shadow-[0_0_15px_rgba(34,211,238,0.15)]`
                      : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700 hover:bg-slate-900/60'
                  }`}
                  id={`faction-btn-${fac.id.toLowerCase()}`}
                >
                  {/* Subtle ambient gradient flare */}
                  {isActive && (
                    <div
                      className="absolute -right-8 -top-8 w-20 h-20 rounded-full blur-2xl pointer-events-none"
                      style={{ backgroundColor: fac.accentColor }}
                    />
                  )}
                  <div className="flex items-center gap-2 mb-1.5">
                    <FacIcon className={`w-4.5 h-4.5 ${isActive ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider">{fac.name}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal line-clamp-2">{fac.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Neural Calibration & Music Control Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start my-4">
          
          {/* Neural Calibrator */}
          <div className="border border-slate-800 bg-slate-950/80 p-4 rounded-xl relative">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                Synaptic Calibration
              </span>
              <span className="text-xs font-mono font-bold text-cyan-400">{syncRate}% Sync</span>
            </div>

            {/* Simulated progress bar */}
            <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800/50 mb-3.5">
              <div
                className="bg-gradient-to-r from-cyan-500 to-indigo-500 h-full transition-all duration-150"
                style={{ width: `${syncRate}%` }}
              />
            </div>

            <div className="flex gap-2">
              <button
                disabled={calibrating}
                onClick={runCalibration}
                className="flex-1 py-1.5 px-3 rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-slate-950 text-xs font-mono font-bold transition-all shadow-md active:scale-95 disabled:opacity-50"
                id="btn-calibrate-neural"
              >
                {calibrating ? 'CALIBRATING...' : 'CALIBRATE NEURAL'}
              </button>
              <button
                onClick={() => setSyncRate(50)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-900 text-slate-400 text-xs font-mono"
                title="Reset Calibration"
              >
                RESET
              </button>
            </div>
          </div>

          {/* Music Controller with visualizer */}
          <div className="border border-slate-800 bg-slate-950/80 p-4 rounded-xl flex flex-col justify-between h-full min-h-[110px]">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Radio className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                Atmospheric Audio Loop
              </span>
              <button
                onClick={toggleMusic}
                className={`p-1.5 rounded-lg border transition-all ${
                  musicPlaying
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                id="btn-music-toggle"
              >
                {musicPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 mt-3">
              {/* Visualizer canvas */}
              <canvas ref={visualizerCanvasRef} className="h-9 w-[180px] bg-slate-950 rounded-lg border border-slate-900" />
              
              <button
                onClick={toggleMusic}
                className={`py-1.5 px-3 rounded-lg font-mono text-xs font-bold transition-all flex items-center gap-1.5 shadow-md active:scale-95 ${
                  musicPlaying
                    ? 'bg-amber-500/10 hover:bg-amber-500/15 text-amber-400 border border-amber-500/30'
                    : 'bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white'
                }`}
              >
                {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {musicPlaying ? 'MUTE AMBIENT' : 'PLAY SYNTH'}
              </button>
            </div>
          </div>

        </div>

        {/* Enter the Forge Launcher CTA */}
        <div className="flex flex-col sm:flex-row gap-4 items-center border-t border-slate-800/80 pt-6 mt-4">
          <button
            onClick={onEnter}
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-400 via-cyan-500 to-indigo-500 hover:from-cyan-300 hover:via-cyan-400 hover:to-indigo-400 text-slate-950 font-mono font-extrabold text-sm uppercase tracking-widest shadow-xl shadow-cyan-500/10 hover:shadow-cyan-400/20 active:scale-98 transition-all flex items-center justify-center gap-2 group cursor-pointer"
            id="btn-enter-the-forge"
          >
            <Compass className="w-5 h-5 animate-spin" style={{ animationDuration: '6s' }} />
            Initialize Neural Link & Enter Forge
          </button>
          
          <div className="flex gap-4 font-mono text-[9px] text-slate-500">
            <div className="flex flex-col">
              <span className="text-slate-400 font-bold uppercase">VAE CHASSIS CORE</span>
              <span>STABILITY RATE: 99.4%</span>
            </div>
            <div className="flex flex-col border-l border-slate-800 pl-4">
              <span className="text-slate-400 font-bold uppercase">SDF VOXELS</span>
              <span>GRID LIMIT: 1024³ px</span>
            </div>
          </div>
        </div>

      </div>

      {/* Right Column: High-fidelity image representation & diagnostic terminal */}
      <div className="w-full lg:w-[420px] border-t lg:border-t-0 lg:border-l border-slate-800 bg-[#040811]/90 p-6 flex flex-col justify-between z-20 relative overflow-y-auto">
        
        {/* Ash Pilot Segmented View Controller */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">
              COGNITIVE_VISUAL: ASH_PILOT
            </span>
            
            {/* View Mode Segmented Controls */}
            <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800/80">
              <button
                onClick={() => {
                  setViewMode('3d');
                  setLogs((prev) => [...prev, '>> DISPLAY: Initiating high-resolution 3D neural mesh.']);
                }}
                className={`px-2 py-1 rounded text-[9px] font-mono transition-all flex items-center gap-1 ${
                  viewMode === '3d'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 shadow-sm'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Box className="w-3 h-3" />
                3D_MESH
              </button>
              <button
                onClick={() => {
                  setViewMode('2d');
                  setLogs((prev) => [...prev, '>> DISPLAY: Restored 2D optical telemetry telemetry.']);
                }}
                className={`px-2 py-1 rounded text-[9px] font-mono transition-all flex items-center gap-1 ${
                  viewMode === '2d'
                    ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 shadow-sm'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Eye className="w-3 h-3" />
                2D_REF
              </button>
            </div>
          </div>

          {/* Conditional Viewer (3D Mesh vs 2D Frame) */}
          {viewMode === '3d' ? (
            <div className="animate-fade-in">
              <Hero3DModel accentColor={activeFaction.accentColor} />
            </div>
          ) : (
            <div className="relative rounded-2xl border border-slate-800/90 overflow-hidden bg-slate-950/80 p-1 bg-gradient-to-b from-slate-900 to-slate-950 shadow-2xl group animate-fade-in">
              {/* Visual scanlines effect */}
              <div className="absolute inset-0 bg-scanlines pointer-events-none opacity-25 z-10" />

              {/* Glowing corner brackets */}
              <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-cyan-400/60 z-10" />
              <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-cyan-400/60 z-10" />
              <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-cyan-400/60 z-10" />
              <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-cyan-400/60 z-10" />

              {/* Image Source with secure referrer policy */}
              <img
                src="/images/Copilot_20260708_155411.png"
                alt="Ash Pilot Tactical Helmet"
                className="w-full h-auto aspect-video sm:aspect-square object-cover rounded-xl border border-slate-800 filter brightness-90 hover:brightness-100 transition-all duration-300"
                referrerPolicy="no-referrer"
              />

              {/* Overlay system status tags */}
              <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center z-10 bg-slate-950/85 backdrop-blur-md py-1.5 px-3 rounded-lg border border-slate-800/80">
                <span className="text-[10px] font-mono text-cyan-400 flex items-center gap-1.5 font-bold">
                  <Cpu className="w-3 h-3 text-cyan-400 animate-pulse" />
                  ACTIVE_LINK
                </span>
                <span className="text-[9px] font-mono text-slate-400 uppercase">
                  LATENT MATCHING OK
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Diagnostic Command Logs */}
        <div className="mt-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold">Diagnostics Loop</span>
            <span className="text-[9px] font-mono text-green-500 uppercase flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping" />
              live feeds
            </span>
          </div>
          <div className="h-28 bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[9.5px] text-slate-400 overflow-y-auto space-y-1.5 scrollbar-none flex flex-col justify-end">
            {logs.slice(-5).map((log, i) => (
              <div key={i} className="leading-snug">
                {log.startsWith('>>') ? (
                  <span className="text-cyan-400/90">{log}</span>
                ) : (
                  <span>{log}</span>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
