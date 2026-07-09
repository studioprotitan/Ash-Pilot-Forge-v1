import React, { useState, useEffect } from 'react';
import { Lock, Unlock, ShieldAlert, Key, RefreshCw, FileText, Check, X, ExternalLink, Fingerprint, Eye, EyeOff, Cpu, Workflow, Sliders, Network, Tv, FileCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AdvancedSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdvancedSettingsModal({ isOpen, onClose }: AdvancedSettingsModalProps) {
  const [developerKey, setDeveloperKey] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [showKey, setShowKey] = useState(false);
  
  // Simulated 2FA dynamic state
  const [generated2FACode, setGenerated2FACode] = useState('');
  const [timeLeft, setTimeLeft] = useState(30);
  const [isCodeActive, setIsCodeActive] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  // Correct credentials for simulation
  const CORRECT_DEV_KEY = 'GENESIS-PILOT-88';

  // Log function helper
  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${msg}`]);
  };

  // Generate a random 6 digit code
  const handleRequest2FACode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGenerated2FACode(code);
    setTimeLeft(30);
    setIsCodeActive(true);
    setVerificationError('');
    addLog(`>> SECURE_2FA: Generated encrypted TOTP token. Sending transmission...`);
  };

  // Countdown timer for 2FA token
  useEffect(() => {
    if (!isCodeActive || timeLeft <= 0) {
      if (timeLeft === 0 && isCodeActive) {
        setIsCodeActive(false);
        setGenerated2FACode('');
        addLog(`>> SECURE_2FA: TOTP token expired. Please request a new token.`);
      }
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, isCodeActive]);

  // Initial logs when opened
  useEffect(() => {
    if (isOpen) {
      setLogs([
        '>> SYS: Terminal secure layer engaged.',
        '>> AUTH: Awaiting developer credentials signature.',
      ]);
      setDeveloperKey('');
      setTwoFactorCode('');
      setVerificationError('');
      setIsVerifying(false);
      setIsAuthenticated(false);
      setIsCodeActive(false);
      setGenerated2FACode('');
    }
  }, [isOpen]);

  const handleAuthenticate = (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationError('');

    if (!developerKey.trim()) {
      setVerificationError('Developer Access Key is required.');
      return;
    }

    if (developerKey.trim().toUpperCase() !== CORRECT_DEV_KEY) {
      setVerificationError('Invalid Developer Access Key signature.');
      addLog('>> AUTH_FAILURE: Access Key mismatch detected.');
      return;
    }

    if (!twoFactorCode.trim()) {
      setVerificationError('2-Factor TOTP passcode is required.');
      return;
    }

    if (!generated2FACode) {
      setVerificationError('Please request a 2FA passcode first.');
      return;
    }

    if (twoFactorCode.trim() !== generated2FACode) {
      setVerificationError('Invalid 2FA token. Code does not match the active vault key.');
      addLog('>> AUTH_FAILURE: 2FA checksum mismatch.');
      return;
    }

    // Success flow
    setIsVerifying(true);
    addLog('>> SYS: Checking authentication challenge credentials...');
    
    setTimeout(() => {
      setIsVerifying(false);
      setIsAuthenticated(true);
      addLog('>> ACCESS_GRANTED: Developer authority level verified.');
    }, 1500);
  };

  const handleLockOut = () => {
    setIsAuthenticated(false);
    setDeveloperKey('');
    setTwoFactorCode('');
    setIsCodeActive(false);
    setGenerated2FACode('');
    addLog('>> ACCESS_REVOKED: Developer terminal locked.');
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
        
        {/* Modal Outer Shell */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="w-full max-w-2xl bg-[#070b16] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[90vh] md:max-h-[600px]"
          id="advanced-settings-modal"
        >
          {/* Left Column: Security Status / Real-time Logs */}
          <div className="w-full md:w-[220px] bg-slate-950/50 border-b md:border-b-0 md:border-r border-slate-800/80 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Fingerprint className={`w-5 h-5 ${isAuthenticated ? 'text-green-400' : 'text-cyan-400 animate-pulse'}`} />
                <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase font-bold">Terminal status</span>
              </div>
              
              <div className="mt-2 py-1 px-2.5 rounded-lg border border-slate-800 bg-slate-950 font-mono text-[9px] text-slate-400 flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isAuthenticated ? 'bg-green-500' : 'bg-amber-500 animate-pulse'}`} />
                {isAuthenticated ? 'AUTH_LEVEL: ADMIN' : 'AUTH_LEVEL: LOCKED'}
              </div>
            </div>

            {/* Terminal activity log feed */}
            <div className="mt-4 flex-1 flex flex-col justify-end">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5">Security Stream</span>
              <div className="h-40 bg-slate-950 border border-slate-900 rounded-lg p-2 font-mono text-[8.5px] text-slate-400 space-y-1 overflow-y-auto scrollbar-none select-none">
                {logs.map((log, index) => (
                  <div key={index} className="leading-snug">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Interaction Form or Decrypted Specs */}
          <div className="flex-1 p-6 flex flex-col justify-between relative overflow-y-auto">
            {/* Header / Close button */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-800/60 mb-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className={`w-4.5 h-4.5 ${isAuthenticated ? 'text-green-400' : 'text-amber-500'}`} />
                <h3 className="font-display font-bold text-sm tracking-wide text-white uppercase">
                  {isAuthenticated ? 'Genesis Vault Decrypted' : 'Developer Security Link'}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-all"
                title="Close terminal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Main Interactive Screen */}
            {!isAuthenticated ? (
              /* Awaiting Authentication Screen */
              <form onSubmit={handleAuthenticate} className="space-y-4 flex-1 flex flex-col justify-center">
                <div className="p-3 bg-slate-950/90 border border-slate-800/80 rounded-xl mb-1 text-[11px] font-mono text-slate-400 leading-normal">
                  <span className="text-cyan-400 font-bold block mb-1">🔑 CRITICAL CREDENTIALS INFO:</span>
                  To access the secure <strong className="text-white">arXiv Paper</strong> and high-level architectural metrics, supply the verified parameters:
                  <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] text-slate-300">
                    <div>DEV KEY: <code className="text-cyan-400 font-bold">{CORRECT_DEV_KEY}</code></div>
                    <div>2FA PASSCODE: <code className="text-amber-400 font-bold">{isCodeActive ? generated2FACode : '[Send token first]'}</code></div>
                  </div>
                </div>

                {/* Developer Access Key Input */}
                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block mb-1.5 font-bold">
                    Developer Access Key (1st Factor)
                  </label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={developerKey}
                      onChange={(e) => setDeveloperKey(e.target.value)}
                      placeholder="e.g. GENESIS-PILOT-88"
                      className="w-full pl-9 pr-10 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl text-xs font-mono text-white outline-none transition-all placeholder:text-slate-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* 2FA Input with Trigger Button */}
                <div>
                  <div className="flex justify-between items-baseline mb-1.5">
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold">
                      2FA Passcode Token (2nd Factor)
                    </label>
                    
                    {/* Trigger 2FA Generation */}
                    <button
                      type="button"
                      onClick={handleRequest2FACode}
                      className="text-[9.5px] font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer bg-cyan-950/20 py-0.5 px-2 rounded border border-cyan-800/30"
                    >
                      <RefreshCw className={`w-3 h-3 ${isCodeActive ? 'animate-spin' : ''}`} />
                      {isCodeActive ? `New Token (${timeLeft}s)` : 'Send Code to HUD'}
                    </button>
                  </div>

                  <input
                    type="text"
                    maxLength={6}
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit passcode"
                    disabled={!isCodeActive}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl text-center text-sm font-mono tracking-widest text-white outline-none transition-all placeholder:text-slate-600"
                  />
                </div>

                {/* Feedback Error Msg */}
                {verificationError && (
                  <div className="p-2.5 rounded-lg border border-red-500/20 bg-red-950/15 text-red-400 text-[10px] font-mono">
                    ⚠️ {verificationError}
                  </div>
                )}

                {/* Submit Actions */}
                <div className="pt-2 flex gap-2">
                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="flex-1 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 text-xs font-mono font-extrabold tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isVerifying ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        VALIDATING 2-FACTOR CHALLENGE...
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        AUTHENTICATE DEVELOPER CORE
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              /* Decrypted Dashboard / Advanced Settings & arXiv Paper Citation */
              <div className="space-y-4 flex-1 flex flex-col justify-between animate-fade-in">
                
                {/* Header Welcome banner */}
                <div className="p-3.5 bg-green-950/10 border border-green-500/20 rounded-xl flex items-center gap-3">
                  <div className="p-1.5 rounded-lg bg-green-500/20 text-green-400 shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                  <div className="font-mono text-xs text-slate-300 leading-normal">
                    <strong className="text-white uppercase">Decryption verified!</strong> Welcome to the Genesis Verse model schema repository.
                  </div>
                </div>

                {/* arXiv Paper citation card (Required to be here!) */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl relative group overflow-hidden">
                  <div className="absolute top-0 right-0 py-1 px-2.5 bg-cyan-950/40 border-b border-l border-cyan-800/30 text-[8.5px] font-mono text-cyan-400 uppercase font-semibold">
                    Research Article Reference
                  </div>

                  <div className="flex items-start gap-3 mt-1.5">
                    <FileText className="w-9 h-9 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="space-y-1.5 flex-1">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">arXiv:2505.14521</span>
                      <h4 className="text-xs font-mono font-bold text-white leading-normal">
                        Sparc3D: Sparse 3D Representation and Reconstruction VAE Suite
                      </h4>
                      <p className="text-[10px] font-mono text-slate-400 leading-relaxed">
                        Pioneers dynamic sparse convolutional autoencoding combined with neural Signed Distance Fields for generative 3D meshes on latent manifolds.
                      </p>
                      
                      <div className="pt-2">
                        <a
                          href="https://arxiv.org/abs/2505.14521"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 py-1.5 px-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10.5px] font-mono font-bold rounded-lg transition-all shadow-md cursor-pointer"
                        >
                          View Official Paper
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Advanced Mathematical Weights & Architecture parameters */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg">
                    <span className="text-[8.5px] font-mono text-slate-500 block uppercase font-bold">VAE Latent Coordinate Dim</span>
                    <span className="text-xs font-mono font-semibold text-white">512 Dimensions (μ & σ vectors)</span>
                  </div>
                  <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg">
                    <span className="text-[8.5px] font-mono text-slate-500 block uppercase font-bold">Convolutional Kernels</span>
                    <span className="text-xs font-mono font-semibold text-white">3D Sparse submanifold sparse-conv</span>
                  </div>
                  <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg">
                    <span className="text-[8.5px] font-mono text-slate-500 block uppercase font-bold">Loss Objectives</span>
                    <span className="text-xs font-mono font-semibold text-white">SDF Chamfer Dist + L1 Surface Rec</span>
                  </div>
                  <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg">
                    <span className="text-[8.5px] font-mono text-slate-500 block uppercase font-bold">Voxel Subdivision Limit</span>
                    <span className="text-xs font-mono font-semibold text-white">1024³ sparse occupancy grid</span>
                  </div>
                </div>

                {/* Technical Overview (Spec Standards) */}
                <div className="border-t border-slate-800/60 pt-4 space-y-2.5">
                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-1.5 font-bold">
                    Technical Overview (Spec Standards)
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { label: 'ENGINE READY', val: 'Unreal Engine 5.3+', sub: 'Render ready', icon: Cpu, color: 'text-cyan-400 bg-cyan-500/5 border-cyan-500/10' },
                      { label: 'RIG COMPATIBLE', val: 'MetaHuman / Custom', sub: 'Skeleton map', icon: Workflow, color: 'text-amber-400 bg-amber-500/5 border-amber-500/10' },
                      { label: 'BLENDSHAPES', val: '52 ARKit Standard', sub: 'Exact naming', icon: Sliders, color: 'text-emerald-400 bg-emerald-500/5 border-emerald-500/10' },
                      { label: 'TOPOLOGY', val: 'Quad Dominant', sub: 'Production Grade', icon: Network, color: 'text-rose-400 bg-rose-500/5 border-rose-500/10' },
                      { label: 'TEXTURES', val: '2K / 4K Resolution', sub: 'PBR Optimized', icon: Tv, color: 'text-purple-400 bg-purple-500/5 border-purple-500/10' },
                      { label: 'CUSTOMIZATION', val: 'Modular Stack', sub: 'Fully extensible', icon: FileCheck, color: 'text-indigo-400 bg-indigo-500/5 border-indigo-500/10' },
                    ].map((tech) => {
                      const Icon = tech.icon;
                      return (
                        <div
                          key={tech.label}
                          className={`p-2 rounded-xl border flex flex-col gap-0.5 text-center items-center justify-center font-mono ${tech.color}`}
                        >
                          <Icon className="w-4 h-4 mb-1 shrink-0 animate-pulse" />
                          <span className="text-[8px] text-slate-500 uppercase tracking-wider">{tech.label}</span>
                          <span className="text-[10.5px] font-semibold text-slate-200 leading-tight">{tech.val}</span>
                          <span className="text-[8px] text-slate-400">{tech.sub}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Lock Terminal option */}
                <div className="pt-2 border-t border-slate-850/80 flex justify-end">
                  <button
                    onClick={handleLockOut}
                    className="py-1.5 px-3 rounded-lg border border-rose-800/40 hover:border-rose-500/30 text-rose-400 hover:bg-rose-950/20 text-[10px] font-mono transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Lock className="w-3 h-3" />
                    Lock Developer Terminal
                  </button>
                </div>

              </div>
            )}
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
