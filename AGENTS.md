# AGENTS.md

> **Single Source of Truth & Agentic AI Collaboration Protocol**  
> This document is designed to facilitate seamless cross-chat handoffs and ensure all collaborating Agentic AI assistants (e.g., Google AI Studio Coding Agent, Claude AI, ChatGPT) maintain perfect alignment, styling consistency, and functional integrity.

---

## 🚀 1. Project Overview & Current Architecture

**Genesis Verse** (V1.0) is a high-fidelity, interactive, sci-fi pilot cockpit simulator and tactical forge engine designed around the aesthetics of the "Ash Pilot" universe. It includes the following core systems:

1. **Neural Hub / Landing Page (`HeroLandingPage.tsx` & `Hero3DModel.tsx`)**
   - Implements a stunning, cinematic interactive dashboard with retro-cyber vibes.
   - Features a **3D View Mode** rendering the high-fidelity cuirass mesh (`depth-3D-ash-cuirass-purple-a.glb`) using React Three Fiber and OrbitControls, complete with glowing magenta/cyan lights and an error boundary to load a tactical wireframe torus hologram fallback if the model is unavailable.
   - Restores a **2D Reference View Mode** displaying the safe-referenced `/images/Copilot_20260708_155411.png` telemetry image.
   - Real-time diagnostics logger and background neural-frequency audio generator.

2. **Suit Forge (`ForgeCanvas.tsx` & `SDFControls.tsx`)**
   - Dynamic 3D procedural voxel and signed distance sculpting system.
   - Includes a floating **Suit Design Reference Panel** mapping a high-resolution reference visual (`public/images/suit_forge_reference.png`) as a direct design blueprint.
   - **Local Storage Configuration Persistence**: Automatically saves and loads custom `ForgePart` configurations locally in the background. Features interactive "Export Config" and "Import Config" actions to seamlessly download or load complete configuration JSON files.
   - **Emissive Material Pulse Engine**: Connects selection events and modification toggles with direct real-time exponential-decay emissive pulses. Selected parts dynamically feature a breathing cyan glow highlight.
   - **Interactive Material Forge Customizer**: Provides color pickers, emissive glow selectors, and precise intensity sliders for the active layer selection in the part assembly panel.

3. **Pilot HMI Forge (`HMIFaceForge.tsx`)**
   - High-fidelity interface managing 52 distinct Apple ARKit facial blendshape categories (Brow, Eyes, Nose, Mouth, Jaw, Expressions).
   - Interactive slider metrics with real-time vector coordinate feedback.

4. **Cognitive Brain (`CognitiveBrain.tsx`)**
   - Implements dynamic diagnostic charts using `recharts` to monitor cerebral activity, stress limits, and neural fatigue logs.

5. **Weapons Forge (`WeaponsForge.tsx`)**
   - High-fidelity 3D weapon mounting platform loading the `futuristic+carbine+3d+model.glb` GLTF mesh safely within an OrbitControls layout.
   - Features an interactive **Exploded View controller** that separates the loaded weapon model into its constituent modular components with real-time slider controls and preset breakdown configurations.
   - Features a custom `ModelErrorBoundary` that renders a holographic fallback wireframe with custom responsive parts breakdown if the 3D model fails to resolve.

6. **Advanced Security Settings (`AdvancedSettingsModal.tsx`)**
   - A multi-factor authentication terminal built using Framer Motion (`motion/react`).
   - Requires a double-challenge verification:
     - **1st Factor**: Developer Access Key (`GENESIS-PILOT-88`).
     - **2nd Factor**: Secure 6-digit dynamic TOTP token generated in-HUD.
   - **Genesis Vault Decryption**: Once authenticated, reveals high-level mathematical VAE coordinate dimensions and features a clickable citation card linking directly to the pioneering research paper: **arXiv:2505.14521 (Sparc3D VAE Suite)**.

7. **Pilot HUD Overlay (`HUDDisplay.tsx`)**
   - Renders vital stats (Neural Sync, Thermal Load, Radiation Filter, Neural Load) with customized circular progress gauges.
   - **NEW: Interactive Tooltips**: Hovering over any statistic opens a detailed system diagnostic explaining the sub-sensor function (e.g., motor cortex alignment for Neural Sync).

---

## 🎯 2. The Single Source of Truth (SSOT)

To prevent conflicting updates and regressions, all agents must respect these specific data anchors:

- **Metadata Anchor (`metadata.json`)**
  - App Name: `Genesis Verse`  
  - Permissions: `["camera", "microphone", "geolocation"]`  
  - Major Capabilities: `["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]`
- **Application Types (`src/types.ts`)**
  - Contains structural shapes for `SDFParams`, `DeformationParams`, `ForgePart`, and `GenerationState`.
- **Installed Assets**
  - **3D Meshes** (`public/models/`):
    - Head/Chest: `depth-3D-ash-cuirass-purple-a.glb`
    - Weapon: `futuristic+carbine+3d+model.glb`
    - Animation reference: `jog-fwd-variants.glb`
  - **Visual Telemetry** (`public/images/`):
    - Pilot Helmet Graphic: `Copilot_20260708_155411.png`
    - Suit Design Reference: `suit_forge_reference.png`

---

## 🛠️ 3. Evolving the Code Base: Compliance Checklist

Every subsequent modification **must** pass this strict compliance gate:

### 🎨 Styling & Design Philosophy
- [ ] **Utility CSS Only**: Use only Tailwind CSS utility classes. Absolutely no custom `.css` files (with the exception of `@import` tags in `src/index.css`) or inline `style` attributes.
- [ ] **Typography**: Display headings must use the space-forward styling of `font-sans` (Inter/Space Grotesk). Code tags, coordinates, and diagnostic logs must use `font-mono` (JetBrains Mono).
- [ ] **Color Contrast**: Ensure deep background shades (`#040811` or `slate-950`) use legible text colors (`slate-300`, `cyan-400`, `amber-400`) to guarantee high-contrast readability.
- [ ] **No Tech-Larping**: Labels must be clean, human-readable, and functional. Do not add fictitious terminal clutter, status lines, or container ports to headers/footers unless requested.

### 🔌 Component Design & Integrations
- [ ] **Lucide Icons Only**: All vector elements must be imported from `lucide-react`. Do not write raw SVG wrappers.
- [ ] **Resilient 3D Loading**: Always wrap `@react-three/fiber` `<Canvas>` models inside a React `ErrorBoundary` fallback component to prevent WebGL context failures or missing GLB file crashes from freezing the UI.
- [ ] **Framer Motion**: Always import animations from `motion/react` rather than legacy packages.
- [ ] **Responsive Density**: The main header layout must use fluid container wrapping (e.g., `flex-col lg:flex-row`) to prevent layout overlaps on narrow screens. Avoid tight flex arrays that overflow.

### 📂 Backend & Dev Server Compliance
- [ ] **Dev Server Port**: The development server must run on port `3000` bound to host `0.0.0.0` (handled automatically via reverse proxy).
- [ ] **Bundling**: Keep the server entry point `server.ts` completely compliant with the compiled `dist/server.cjs` script.
