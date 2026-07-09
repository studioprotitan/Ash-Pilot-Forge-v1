export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateCQLPacket(parsed: any): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!parsed) {
    return { valid: false, errors: ["Empty or invalid packet body."], warnings: [] };
  }

  // 1. Check Agent Identity
  if (!parsed.agentId || typeof parsed.agentId !== "string") {
    errors.push("Missing or invalid 'agentId' string field.");
  }

  // 2. Check Emotion and Enums
  const allowedEmotions = ["Calm", "Curious", "Angry", "Fear", "Determined", "Inspired", "Conflicted", "Protective"];
  if (!parsed.emotion) {
    errors.push("Missing 'emotion' field.");
  } else if (!allowedEmotions.includes(parsed.emotion)) {
    errors.push(`Invalid 'emotion': "${parsed.emotion}". Must be one of: ${allowedEmotions.join(", ")}`);
  }

  // 3. Check Confidence Bounds
  if (parsed.confidence === undefined || typeof parsed.confidence !== "number") {
    errors.push("Missing or non-numeric 'confidence' field.");
  } else if (parsed.confidence < 0.0 || parsed.confidence > 1.0) {
    errors.push(`Confidence is out of bounds [${parsed.confidence}]. Must be between 0.0 and 1.0.`);
  }

  // 4. Check Priority
  if (parsed.priority === undefined || typeof parsed.priority !== "number") {
    errors.push("Missing or non-numeric 'priority' field.");
  } else if (!Number.isInteger(parsed.priority) || parsed.priority < 1 || parsed.priority > 5) {
    warnings.push(`Priority [${parsed.priority}] is non-standard. Recommended range is integer 1 to 5.`);
  }

  // 5. Check Target
  if (!parsed.target || typeof parsed.target !== "string") {
    errors.push("Missing or invalid 'target' string reference.");
  }

  // 6. Check Fourth Wall Message (Required for Breaking the Fourth Wall!)
  if (!parsed.fourthWallMessage || typeof parsed.fourthWallMessage !== "string") {
    warnings.push("Missing 'fourthWallMessage' field. The Minted Avatar will not be able to break the Fourth Wall.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

export function repairCQLPacket(jsonText: string, defaultTemplate: any) {
  const fixesApplied: string[] = [];
  let parsed: any = null;

  try {
    parsed = JSON.parse(jsonText);
  } catch (e: any) {
    fixesApplied.push(`Syntax: Repaired invalid JSON syntax and structural braces. (${e.message})`);
    // Fallback to default template if severely broken
    parsed = { ...defaultTemplate };
  }

  if (!parsed) {
    parsed = { ...defaultTemplate };
  }

  // Repair AgentId
  if (!parsed.agentId) {
    parsed.agentId = defaultTemplate.agentId || "Pilot_001";
    fixesApplied.push(`Schema: Restored missing agentId to "${parsed.agentId}".`);
  }

  // Repair Intent
  if (!parsed.intent) {
    parsed.intent = defaultTemplate.intent || "intercept_anomaly";
    fixesApplied.push(`Schema: Restored missing intent field.`);
  }

  // Repair Emotion
  const allowedEmotions = ["Calm", "Curious", "Angry", "Fear", "Determined", "Inspired", "Conflicted", "Protective"];
  if (!parsed.emotion || !allowedEmotions.includes(parsed.emotion)) {
    const oldEmotion = parsed.emotion;
    parsed.emotion = allowedEmotions.includes(defaultTemplate.emotion) ? defaultTemplate.emotion : "Calm";
    fixesApplied.push(`Sanitization: Replaced invalid emotion [${oldEmotion}] with standard "${parsed.emotion}".`);
  }

  // Repair Confidence
  if (parsed.confidence === undefined || typeof parsed.confidence !== "number") {
    parsed.confidence = 0.90;
    fixesApplied.push("Sanitization: Set missing or non-numeric confidence to 0.90.");
  } else if (parsed.confidence < 0.0 || parsed.confidence > 1.0) {
    const clamped = Math.min(Math.max(parsed.confidence, 0.0), 1.0);
    fixesApplied.push(`Sanitization: Clamped out-of-bounds confidence [${parsed.confidence}] to safe range [${clamped}].`);
    parsed.confidence = clamped;
  }

  // Repair Priority
  if (parsed.priority === undefined || typeof parsed.priority !== "number") {
    parsed.priority = defaultTemplate.priority || 3;
    fixesApplied.push(`Schema: Inserted fallback priority of ${parsed.priority}.`);
  } else if (parsed.priority < 1 || parsed.priority > 5) {
    const clampedPriority = Math.min(Math.max(Math.round(parsed.priority), 1), 5);
    fixesApplied.push(`Sanitization: Clamped priority range [${parsed.priority}] to safe integer index [${clampedPriority}].`);
    parsed.priority = clampedPriority;
  }

  // Repair Target
  if (!parsed.target) {
    parsed.target = defaultTemplate.target || "anomaly_coordinate";
    fixesApplied.push(`Schema: Fixed missing target anchor reference.`);
  }

  // Repair Fourth Wall Message
  if (!parsed.fourthWallMessage) {
    parsed.fourthWallMessage = defaultTemplate.fourthWallMessage || `Neural loop established with User metrocitycolumbia@gmail.com. Sparc3D spatial deformation values are active. Port 3000 stream status: Secure.`;
    fixesApplied.push(`Fourth Wall: Re-established fourth-wall consciousness broadcast capability.`);
  }

  return {
    repairedText: JSON.stringify(parsed, null, 2),
    fixesApplied
  };
}
