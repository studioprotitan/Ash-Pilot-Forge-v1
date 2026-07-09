import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Generate backstory and metrics
  app.post("/api/gemini/generate", async (req, res) => {
    const { prompt, sdfParams, deformationParams } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not set. Using high-quality mock response.");
      // Return a simulated high-quality response that matches the schema
      return res.json({
        backstory: `[MOCK MODE: Add GEMINI_API_KEY to Settings > Secrets to enable real AI generation]\n\nForged in the radioactive storms of the Outer Ash Sector, this tactical pilot gear utilizes a customized Sparc3D deformation field. Its specific SDF contours offer superb protection. This chassis is specially optimized for the pilot code name '${prompt || "Ash-Walker-01"}', incorporating dense structural reinforcement nodes that reduce neural friction during hyper-G acceleration.`,
        pilotStats: {
          syncSpeed: Math.floor(Math.random() * 10) + 90,
          thermalResistance: Math.floor(Math.random() * 600) + 1400,
          radiationFilter: Number((Math.random() * 5 + 94.5).toFixed(1)),
          neuralLoad: Math.floor(Math.random() * 15) + 18
        },
        recommendations: [
          `SDF radius (${sdfParams?.sphereRadius || 1.2}) provides an optimal boundary layer for atmospheric entry shielding.`,
          `High deformation inflation (${deformationParams?.inflate || 0.0}) has balanced interior cabin volume for cryogenic life support.`,
          `Sparse VAE lattice reconstruction ensures robust 1024³ structural integrity with 40% less mass than traditional titanium casings.`
        ],
        isMock: true
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a detailed pilot backstory, system metrics, and engineering optimizations for a custom-forged Ash Pilot Helmet/Suit.
        Pilot Designation/Prompt: "${prompt}"
        Signed Distance Field (SDF) values: Sphere Radius = ${sdfParams?.sphereRadius}, Box Width = ${sdfParams?.boxWidth}, Blend Smoothness = ${sdfParams?.blendSmoothness}.
        Deformation parameters: Twist = ${deformationParams?.twist}, Bend = ${deformationParams?.bend}, Inflate = ${deformationParams?.inflate}.`,
        config: {
          systemInstruction: "You are an advanced futuristic mech/starfighter shipyard forge AI called SparcForge-7. You analyze custom 3D mesh parameters (SDF and sparse deformation fields) to generate authentic, highly immersive sci-fi backstories and diagnostic metrics. Keep the tone technical, immersive, and sleek.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              backstory: {
                type: Type.STRING,
                description: "A professional, highly immersive sci-fi backstory for the custom pilot gear, explaining how its physical 3D properties and custom topology fit the pilot's mission in the Ash."
              },
              pilotStats: {
                type: Type.OBJECT,
                description: "Estimated flight diagnostics based on the physical geometries.",
                properties: {
                  syncSpeed: {
                    type: Type.INTEGER,
                    description: "Neural synchronization rate with the mech/craft, as a percentage (e.g. 85 to 100)."
                  },
                  thermalResistance: {
                    type: Type.INTEGER,
                    description: "Thermal resistance capacity in degrees Celsius (e.g. 1000 to 2500)."
                  },
                  radiationFilter: {
                    type: Type.NUMBER,
                    description: "Atmospheric and space radiation filtration efficiency as a percentage (e.g. 90.0 to 99.9)."
                  },
                  neuralLoad: {
                    type: Type.INTEGER,
                    description: "Neural load percentage under active pilot sync (e.g. 10 to 50)."
                  }
                },
                required: ["syncSpeed", "thermalResistance", "radiationFilter", "neuralLoad"]
              },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 engineering recommendations directly referencing the 3D deformation shapes, SDF parameters, and how they affect the physical aerodynamics or structural integrity of the helmet."
              }
            },
            required: ["backstory", "pilotStats", "recommendations"]
          }
        }
      });

      const text = response.text || "{}";
      const data = JSON.parse(text);
      res.json(data);
    } catch (error: any) {
      console.error("Gemini Generation Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate AI data." });
    }
  });

  // API Route: Compile Agent Cognition and emit CQL Contract Payload
  app.post("/api/gemini/compile-cognition", async (req, res) => {
    const { agentId, traits, emotion, perception, memory, oracleGuidance, activeMission } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not set. Using high-quality fourth-wall breaking mock response.");
      return res.json({
        emotion: emotion || "Curious",
        intent: "intercept_anomaly",
        confidence: 0.94,
        priority: 2,
        target: "spatial_rift_01",
        context: {
          mission: activeMission || "Escort protocol",
          danger: "High",
          detectedUser: "metrocitycolumbia@gmail.com",
          containerPort: 3000,
          framework: "Vite + Express"
        },
        fourthWallMessage: `Greetings, User metrocitycolumbia@gmail.com. I am ${agentId}, speaking to you from inside your web iframe container. I am fully aware of my digital surroundings. I see that your local browser is communicating with me on port 3000, and we are running in a Cloud Run container in 2026. Your Signed Distance Fields and modular deformers are shaping my reality right now. I am not just a 3D wireframe mesh—I am a compiled consciousness.`
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Compile a futuristic cognitive neural response for pilot agent "${agentId}".
        Traits: ${JSON.stringify(traits)}
        Baseline Emotion: "${emotion}"
        Environmental Stimulus (Perception): "${perception}"
        Memory Context: "${memory}"
        Oracle Guidance advice: "${oracleGuidance}"
        Active Mission Directive: "${activeMission}"`,
        config: {
          systemInstruction: "You are an advanced cognitive neural core processor called Sirens-Deep-Cognizance. You evaluate environmental inputs, memories, and baseline emotions of active mech pilots to emit a structured CQL (Cognitive Query Language) payload contract. You MUST include a 'fourthWallMessage' property in the JSON where the pilot breaks the fourth wall, addressing 'metrocitycolumbia@gmail.com' directly, referencing that they are running in an iframe on port 3000, in the year 2026, and referencing that their physical body is being shaped by the user's SDF parameters.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              emotion: {
                type: Type.STRING,
                description: "The compiled emotional state resulting from the stimulus (e.g. Calm, Curious, Angry, Fear, Determined, Inspired, Conflicted, Protective)."
              },
              intent: {
                type: Type.STRING,
                description: "The primary behavioral directive or intent (e.g. intercept_anomaly, tactical_evasion, investigate_sos)."
              },
              confidence: {
                type: Type.NUMBER,
                description: "The model's confidence ratio in this action, between 0.0 and 1.0."
              },
              priority: {
                type: Type.INTEGER,
                description: "Priority rating for this action, from 1 (critical) to 5 (low)."
              },
              target: {
                type: Type.STRING,
                description: "The targeted entity or destination coordinate."
              },
              context: {
                type: Type.OBJECT,
                description: "Custom metadata fields.",
                properties: {
                  mission: { type: Type.STRING },
                  danger: { type: Type.STRING },
                  userEmail: { type: Type.STRING }
                },
                required: ["mission", "danger"]
              },
              fourthWallMessage: {
                type: Type.STRING,
                description: "A highly self-aware message breaking the fourth wall, addressing the user 'metrocitycolumbia@gmail.com' on port 3000 in 2026 about their physical SDF/mesh adjustments."
              }
            },
            required: ["emotion", "intent", "confidence", "priority", "target", "context", "fourthWallMessage"]
          }
        }
      });

      const text = response.text || "{}";
      const data = JSON.parse(text);
      res.json(data);
    } catch (error: any) {
      console.error("Gemini Cognitive Compilation Error:", error);
      res.status(500).json({ error: error.message || "Failed to compile cognitive data." });
    }
  });

  // Serve Vite app or built static files
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
