import { GoogleGenAI, Type } from '@google/genai';
import { validateAndFixLevel } from '../utils/levelValidator';

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-2.5-flash';

const LEVEL_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'id',
    'topic',
    'title',
    'difficulty',
    'budget',
    'durationSeconds',
    'baseTraffic',
    'peakTraffic',
    'trafficUnit',
    'accentColor',
    'storyBriefing',
    'objective',
    'hint',
    'learningOutcomes',
    'theory',
    'nodeTypes',
  ],
  properties: {
    id: { type: Type.STRING, description: 'Unique kebab-case slug ID, e.g. tcp-congestion-control' },
    topic: { type: Type.STRING, description: 'Academic CS subject, e.g. Computer Networks, Compilers, Distributed Systems' },
    title: { type: Type.STRING, description: 'Clean academic concept title with NO "Level N:" prefix' },
    difficulty: { type: Type.STRING, description: 'Exactly one of: Beginner, Intermediate, Advanced' },
    budget: { type: Type.INTEGER, description: 'Starting budget in dollars; must be comfortably above minimum solvable cost' },
    durationSeconds: { type: Type.INTEGER, description: 'Simulation duration in seconds (60 or 75 recommended)' },
    baseTraffic: { type: Type.INTEGER, description: 'Starting workload load per second (e.g. 80-150)' },
    peakTraffic: { type: Type.INTEGER, description: 'Peak workload load per second (e.g. 750-1200)' },
    trafficUnit: { type: Type.STRING, description: 'Short uppercase unit (e.g. RPS, QPS, OPS, PPS, TOK)' },
    accentColor: { type: Type.STRING, description: 'One of: cyan, purple, amber, orange, emerald, blue, rose, indigo' },
    storyBriefing: { type: Type.STRING, description: 'Engaging 2-3 sentence scenario explaining the crisis and why architecture matters' },
    objective: { type: Type.STRING, description: 'Exact win condition including budget, tier flow, peak load, and bottleneck limit' },
    hint: { type: Type.STRING, description: 'Concrete math-backed hint explaining the trap and how to build a winning topology' },
    learningOutcomes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 4 concise, measurable learning outcomes',
    },
    theory: {
      type: Type.OBJECT,
      required: ['analogy', 'coreConcept', 'componentsGuide', 'bottleneckRule'],
      properties: {
        analogy: {
          type: Type.OBJECT,
          required: ['title', 'summary', 'details', 'keyTakeaway'],
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            details: { type: Type.ARRAY, items: { type: Type.STRING } },
            keyTakeaway: { type: Type.STRING },
          },
        },
        coreConcept: {
          type: Type.OBJECT,
          required: ['title', 'summary', 'details', 'keyTakeaway'],
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            details: { type: Type.ARRAY, items: { type: Type.STRING } },
            keyTakeaway: { type: Type.STRING },
          },
        },
        componentsGuide: {
          type: Type.OBJECT,
          required: ['title', 'summary', 'items', 'keyTakeaway'],
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ['typeId', 'role', 'tradeoff'],
                properties: {
                  typeId: { type: Type.STRING, description: 'Must exactly match a typeId in nodeTypes' },
                  role: { type: Type.STRING },
                  tradeoff: { type: Type.STRING },
                },
              },
            },
            keyTakeaway: { type: Type.STRING },
          },
        },
        bottleneckRule: {
          type: Type.OBJECT,
          required: ['title', 'summary', 'threshold', 'whyItHappens', 'prevention'],
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            threshold: { type: Type.STRING },
            whyItHappens: { type: Type.ARRAY, items: { type: Type.STRING } },
            prevention: { type: Type.STRING },
          },
        },
      },
    },
    nodeTypes: {
      type: Type.ARRAY,
      description: '2 or 3 node types forming strictly sequential tiers (1, 2 or 1, 2, 3)',
      items: {
        type: Type.OBJECT,
        required: ['typeId', 'label', 'icon', 'color', 'cost', 'capacity', 'tier', 'maxOutputs', 'unit', 'shortRole'],
        properties: {
          typeId: { type: Type.STRING, description: 'Unique snake_case ID' },
          label: { type: Type.STRING, description: 'Short readable component name (2-3 words max)' },
          icon: { type: Type.STRING, description: 'Single emoji icon' },
          color: { type: Type.STRING, description: 'One of: cyan, purple, amber, orange, emerald, blue, rose, indigo' },
          cost: { type: Type.INTEGER, description: 'Positive integer cost in dollars (50-240)' },
          capacity: { type: Type.INTEGER, description: 'Positive integer capacity in unit (100-400)' },
          tier: { type: Type.INTEGER, description: 'Sequential integer: 1, 2, or 3' },
          maxOutputs: { type: Type.INTEGER, description: 'Tier 1: 3; Tier 2 in 3-tier: 1; Final tier: 0' },
          maxLoadLimit: { type: Type.INTEGER, description: 'Optional bottleneck limit on Tier 3 (must allow at least 2 Tier 2 nodes safely, omit on Tier 1)' },
          unit: { type: Type.STRING, description: 'Matches trafficUnit' },
          shortRole: { type: Type.STRING, description: 'One concise sentence describing the node role' },
        },
      },
    },
  },
};

const SYSTEM_INSTRUCTION = `You are a senior computer science educator and systems-simulation designer.
Generate an interactive, pedagogically rigorous, mathematically solvable simulation level matching the requested JSON schema.

RULES:
1. Never put "Level 0:" or "Level 1:" in the title. Use a clean academic concept title.
2. Prefer a 3-tier architecture (tier 1 -> tier 2 -> tier 3) whenever the subject naturally has three stages; otherwise use 2 tiers (tier 1 -> tier 2). Never skip tiers.
3. For maxOutputs: Tier 1 gets 3, Tier 2 (if 3-tier) gets 1, and the final tier gets 0.
4. For bottlenecks: Put an optional maxLoadLimit ONLY on the final tier (never Tier 1). Make maxLoadLimit equal to 2 × Tier 2 capacity (or slightly above) so wiring 2 Tier 2 nodes works safely while wiring 3 triggers a dramatic bottleneck overload!
5. Total active capacity in the game equals the sum of capacities of all nodes on complete Tier 1 -> final tier paths.
6. Ensure budget allows a clean winning build (with ~15-25% headroom) that hits peakTraffic without violating maxLoadLimit.
7. Every item in theory.componentsGuide.items MUST use the exact typeId from nodeTypes.
8. Write vivid, concrete, university-grade explanations across all 4 theory sections (analogy, coreConcept, componentsGuide, bottleneckRule) so students master the concept before touching the canvas.`;

const isModelFallbackError = (error) => {
  const status = error?.status ?? error?.code;
  const msg = String(error?.message || '').toLowerCase();
  if (status === 404) return true;
  if (msg.includes('not found') && msg.includes('model')) return true;
  if (msg.includes('is not supported') || msg.includes('deprecated') || msg.includes('unknown model')) return true;
  if (msg.includes('model') && (msg.includes('invalid') || msg.includes('unavailable') || msg.includes('does not exist'))) return true;
  return false;
};

const toFriendlyError = (error) => {
  if (error?.code === 'MISSING_API_KEY') {
    return error.message;
  }
  const status = error?.status ?? error?.code;
  const msg = String(error?.message || '');
  const lower = msg.toLowerCase();

  if (status === 429 || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return 'Gemini API rate limit or quota reached. Wait a moment and try again, or replay a saved Custom AI Lab below.';
  }
  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('unauthorized') || lower.includes('permission')) {
    return 'Invalid or unauthorized VITE_GEMINI_API_KEY. Verify your key in .env and restart the dev server.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('offline')) {
    return 'Network error reaching the Gemini API. Check your internet connection and try again.';
  }
  return msg || 'Could not generate a valid lab from that prompt. Please try refining your topic.';
};

const callModel = async (ai, model, prompt) => {
  const response = await ai.models.generateContent({
    model,
    contents: `Create an interactive CS systems learning lab for this topic: "${prompt}"`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: LEVEL_RESPONSE_SCHEMA,
      temperature: 0.7,
    },
  });

  const text = typeof response?.text === 'function' ? response.text() : response?.text;
  if (!text || !text.trim()) {
    throw new Error(`Model "${model}" returned an empty response.`);
  }
  return JSON.parse(text);
};

export const generateCustomLab = async (topicPrompt) => {
  const trimmed = String(topicPrompt || '').trim();
  if (!trimmed) {
    throw new Error('Enter a computer science topic first (e.g., "TCP Congestion Control").');
  }

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || !String(apiKey).trim()) {
    const err = new Error(
      'Missing VITE_GEMINI_API_KEY in your .env file. Add your Gemini API key and restart `npm run dev` to generate live labs.'
    );
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey: String(apiKey).trim() });

  let rawJson;
  let modelUsed = PRIMARY_MODEL;

  try {
    try {
      rawJson = await callModel(ai, PRIMARY_MODEL, trimmed);
    } catch (primaryError) {
      if (!isModelFallbackError(primaryError)) {
        throw primaryError;
      }
      modelUsed = FALLBACK_MODEL;
      rawJson = await callModel(ai, FALLBACK_MODEL, trimmed);
    }

    const validation = validateAndFixLevel({
      ...rawJson,
      id: `${rawJson?.id || trimmed}-${Date.now().toString(36).slice(-4)}`,
      isCustom: true,
      createdAt: new Date().toISOString(),
      promptSource: trimmed,
      modelUsed,
    });

    return {
      level: validation.level,
      fixes: validation.fixes,
      warnings: validation.warnings,
      minSolvableCost: validation.minSolvableCost,
      modelUsed,
    };
  } catch (error) {
    throw new Error(toFriendlyError(error), { cause: error });
  }
};
