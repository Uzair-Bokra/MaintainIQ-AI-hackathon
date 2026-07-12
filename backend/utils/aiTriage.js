// AI Issue Triage
// Uses Anthropic's Claude API to convert a natural-language complaint into
// structured issue data. Falls back to a safe rule-based generator if the
// API key is missing, the call times out, or the response is invalid —
// so the demo never breaks even without internet/API access.

const TIMEOUT_MS = 12000;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("AI request timed out")), ms)),
  ]);
}

function buildPrompt({ complaint, assetName, assetCategory, assetLocation, assetCondition, recentHistory }) {
  return `You are a maintenance triage assistant for a facility maintenance platform called MaintainIQ.
A user reported a problem with a physical asset. Convert their complaint into structured triage data.

Asset name: ${assetName}
Asset category: ${assetCategory}
Asset location: ${assetLocation}
Asset condition: ${assetCondition}
Recent history: ${recentHistory || "None recorded"}

User complaint: "${complaint}"

Respond with ONLY a valid JSON object (no markdown fences, no preamble) with exactly this shape:
{
  "title": "short professional issue title",
  "category": "one of: Electrical, Mechanical, Plumbing/Leakage, HVAC, Software/Network, Structural, Safety, Performance, General",
  "priority": "one of: Low, Medium, High, Critical",
  "possibleCauses": ["cause 1", "cause 2", "cause 3"],
  "initialChecks": ["safe initial check 1", "safe initial check 2"],
  "recurringWarning": "short note if the complaint suggests a recurring/known failure pattern, otherwise empty string"
}

Rules:
- Never suggest unsafe actions involving live electrical wiring, gas lines, structural repair, or anything requiring a qualified technician to physically open/repair. Initial checks must be things a non-technical person can safely observe (e.g. "check if the unit is powered on", "note whether water is pooling near outlets and keep people away from that area").
- If the complaint describes anything with fire, smoke, sparking, gas smell, exposed wiring, or structural collapse risk, set priority to "Critical" and make the first initial check "Stop using the asset immediately and keep people away until a qualified technician arrives."
- Keep the title under 8 words.`;
}

function ruleBasedFallback(complaint) {
  const text = (complaint || "").toLowerCase();
  let category = "General";
  let priority = "Medium";
  let causes = ["Wear and tear", "Improper use", "Lack of recent servicing"];
  let checks = ["Confirm the asset is powered on and connected", "Note when the problem started and how often it occurs"];
  let recurringWarning = "";

  const dangerWords = ["fire", "smoke", "spark", "gas smell", "exposed wire", "shock", "collapsing", "collapse"];
  const isDangerous = dangerWords.some((w) => text.includes(w));

  if (text.includes("leak") || text.includes("water") || text.includes("drip")) {
    category = "Plumbing/Leakage";
    causes = ["Blocked drain", "Worn seal or gasket", "Loose fitting"];
  } else if (text.includes("noise") || text.includes("sound") || text.includes("vibrat")) {
    category = "Mechanical";
    causes = ["Loose component", "Worn bearing", "Foreign object obstruction"];
  } else if (text.includes("power") || text.includes("electric") || text.includes("spark") || text.includes("short")) {
    category = "Electrical";
    causes = ["Faulty wiring", "Tripped breaker", "Damaged power cable"];
  } else if (text.includes("hdmi") || text.includes("display") || text.includes("screen") || text.includes("flicker") || text.includes("network") || text.includes("wifi") || text.includes("software")) {
    category = "Software/Network";
    causes = ["Loose or damaged cable", "Outdated firmware/drivers", "Signal interference"];
  } else if (text.includes("cool") || text.includes("hot") || text.includes("temperature") || text.includes("ac ") || text.includes("hvac")) {
    category = "HVAC";
    causes = ["Blocked filter", "Low refrigerant", "Thermostat malfunction"];
  }

  if (isDangerous) {
    priority = "Critical";
    checks = ["Stop using the asset immediately and keep people away until a qualified technician arrives.", ...checks];
    recurringWarning = "Flagged as a potential safety hazard — verify immediately.";
  } else if (text.includes("not working") || text.includes("broken") || text.includes("stopped")) {
    priority = "High";
  } else if (text.includes("minor") || text.includes("sometimes") || text.includes("occasionally")) {
    priority = "Low";
  }

  const title = complaint && complaint.length > 0
    ? complaint.split(/[.!?]/)[0].slice(0, 60).trim()
    : "Maintenance issue reported";

  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    category,
    priority,
    possibleCauses: causes,
    initialChecks: checks,
    recurringWarning,
    source: "fallback",
  };
}

async function triageIssue(input) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return ruleBasedFallback(input.complaint);
  }

  try {
    const response = await withTimeout(
      fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 600,
          messages: [{ role: "user", content: buildPrompt(input) }],
        }),
      }),
      TIMEOUT_MS
    );

    if (!response.ok) throw new Error(`AI service returned ${response.status}`);

    const data = await response.json();
    const textBlock = (data.content || []).find((b) => b.type === "text");
    if (!textBlock) throw new Error("No text in AI response");

    const cleaned = textBlock.text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    if (!parsed.title || !parsed.priority) throw new Error("Invalid AI output shape");

    return {
      title: parsed.title,
      category: parsed.category || "General",
      priority: parsed.priority,
      possibleCauses: Array.isArray(parsed.possibleCauses) ? parsed.possibleCauses : [],
      initialChecks: Array.isArray(parsed.initialChecks) ? parsed.initialChecks : [],
      recurringWarning: parsed.recurringWarning || "",
      source: "ai",
    };
  } catch (err) {
    console.error("AI triage failed, using fallback:", err.message);
    return ruleBasedFallback(input.complaint);
  }
}

module.exports = { triageIssue };
