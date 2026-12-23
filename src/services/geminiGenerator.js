import { GoogleGenAI, Type } from '@google/genai';
import { validateAndFixTrack } from '../utils/levelValidator';

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-2.5-flash';

const STAGE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'id',
    'stage',
    'stageTheme',
    'title',
    'difficulty',
    'budget',
    'durationSeconds',
    'baseTraffic',
    'peakTraffic',
    'trafficUnit',
    'storyBriefing',
    'objective',
    'hint',
    'learningOutcomes',
    'theory',
    'quiz',
    'nodeTypes',
  ],
  properties: {
    id: { type: Type.STRING, description: 'Unique kebab-case stage slug ID' },
    stage: { type: Type.INTEGER, description: 'Stage number 1 to 5' },
    stageTheme: { type: Type.STRING, description: 'Theme title for this stage' },
    title: { type: Type.STRING, description: 'Clean academic concept title (no "Stage N:" or "Level N:" prefix)' },
    difficulty: { type: Type.STRING, description: 'Beginner, Intermediate, or Advanced' },
    budget: { type: Type.INTEGER, description: 'Starting budget with ~20% headroom above minimum solvable cost' },
    durationSeconds: { type: Type.INTEGER, description: '45 to 75 seconds' },
    baseTraffic: { type: Type.INTEGER, description: 'Starting load per second (e.g. 60-200)' },
    peakTraffic: { type: Type.INTEGER, description: 'Peak load per second (escalates from Stage 1 to Stage 5)' },
    trafficUnit: { type: Type.STRING, description: 'Short uppercase unit (e.g. RPS, QPS, OPS, TOK, PPS)' },
    storyBriefing: { type: Type.STRING, description: 'Concise 2-sentence engineering crisis briefing' },
    objective: { type: Type.STRING, description: 'Exact win condition including budget, tiers, peak load, and limit' },
    hint: { type: Type.STRING, description: 'Concrete math-backed hint explaining the winning build' },
    learningOutcomes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 concise measurable learning outcomes',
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
    quiz: {
      type: Type.ARRAY,
      description: 'Exactly 3 multiple-choice questions testing this stage',
      items: {
        type: Type.OBJECT,
        required: ['question', 'options', 'correctIndex', 'explanation'],
        properties: {
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Exactly 4 distinct answer choices',
          },
          correctIndex: { type: Type.INTEGER, description: '0, 1, 2, or 3' },
          explanation: { type: Type.STRING, description: 'Short explanation of why the answer is correct' },
        },
      },
    },
    nodeTypes: {
      type: Type.ARRAY,
      description: '2 node types (stages 1-2) or 3 node types (stages 3-5) with sequential tiers',
      items: {
        type: Type.OBJECT,
        required: ['typeId', 'label', 'icon', 'color', 'cost', 'capacity', 'tier', 'maxOutputs', 'unit', 'shortRole'],
        properties: {
          typeId: { type: Type.STRING, description: 'Unique snake_case ID' },
          label: { type: Type.STRING, description: 'Concise component name (2 words max)' },
          icon: { type: Type.STRING, description: 'Single emoji icon' },
          color: { type: Type.STRING, description: 'cyan, purple, amber, orange, emerald, blue, rose, or indigo' },
          cost: { type: Type.INTEGER, description: 'Positive integer cost (50-260)' },
          capacity: { type: Type.INTEGER, description: 'Positive integer capacity (100-420)' },
          tier: { type: Type.INTEGER, description: 'Sequential integer: 1, 2, or 3' },
          maxOutputs: { type: Type.INTEGER, description: 'Tier 1: 3; Tier 2 in 3-tier: 1; Final tier: 0' },
          maxLoadLimit: { type: Type.INTEGER, description: 'Include on Tier 3 in stages 3-5 (~2x Tier 2 capacity); omit on Tier 1' },
          unit: { type: Type.STRING, description: 'Matches trafficUnit' },
          shortRole: { type: Type.STRING, description: 'Short one-line description' },
        },
      },
    },
  },
};

const TRACK_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: ['id', 'topic', 'title', 'description', 'icon', 'accentColor', 'difficultyRange', 'estimatedMinutes', 'stages'],
  properties: {
    id: { type: Type.STRING, description: 'Unique kebab-case track slug' },
    topic: { type: Type.STRING, description: 'Subject name, e.g. Compiler Design' },
    title: { type: Type.STRING, description: 'Clean subject track title' },
    description: { type: Type.STRING, description: 'Engaging 2-sentence overview of the 5-stage syllabus' },
    icon: { type: Type.STRING, description: 'Single emoji representing the subject' },
    accentColor: { type: Type.STRING, description: 'cyan, purple, amber, orange, emerald, blue, rose, or indigo' },
    difficultyRange: { type: Type.STRING, description: 'e.g. Beginner → Advanced' },
    estimatedMinutes: { type: Type.INTEGER, description: 'Estimated completion minutes (e.g. 35)' },
    stages: {
      type: Type.ARRAY,
      items: STAGE_SCHEMA,
      description: 'Exactly 5 progressive stages (stage 1 through stage 5)',
    },
  },
};

const TRACK_SYSTEM_INSTRUCTION = `You are a university computer science professor designing a 5-Stage Guided Interactive Systems Course.
Generate a complete, cohesive 5-stage JSON track covering the requested topic:
- Stage 1 (Beginner, 2 tiers): Core Pipeline & Basic Flow. Gentle budget, no maxLoadLimit.
- Stage 2 (Intermediate, 2 tiers): Throughput & Cost/Capacity Trade-offs. Tight budget where Tier 1 gives better capacity/$.
- Stage 3 (Intermediate, 3 tiers): Single-Point Bottleneck (maxLoadLimit) Management. Put maxLoadLimit = 2 × Tier 2 capacity on Tier 3.
- Stage 4 (Advanced, 3 tiers): Multi-Tier Load Distribution & Resilience. Higher peak requiring balanced fan-in across 2 Tier 3 nodes.
- Stage 5 (Advanced, 3 tiers): Full-System Capstone Surge. Highest peak surge with strict Tier 3 maxLoadLimit and tight budget headroom.

IMPORTANT:
- Keep strings crisp, vivid, accurate, and concise so all 5 stages fit cleanly in one JSON response.
- Each stage MUST have: 4 theory tabs (2 concise bullets in details/whyItHappens), exactly 3 quiz questions (4 options each, correctIndex 0-3), and distinct subject-accurate nodeTypes.
- Every theory.componentsGuide.items entry MUST use an exact typeId from that stage's nodeTypes.
- Active capacity equals sum of capacities of all nodes on complete Tier 1 -> final tier paths. Make budgets comfortably solvable.
- Never put "Stage N:" or "Level N:" prefixes in titles.`;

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
  if (error?.code === 'MISSING_API_KEY') return error.message;
  const status = error?.status ?? error?.code;
  const msg = String(error?.message || '');
  const lower = msg.toLowerCase();

  if (status === 429 || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return 'Gemini API rate limit or quota reached. Wait a moment and try again, or explore a saved track.';
  }
  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('unauthorized') || lower.includes('permission')) {
    return 'Invalid or unauthorized VITE_GEMINI_API_KEY. Verify your key in .env and restart the dev server.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('offline')) {
    return 'Network error reaching Gemini API. Check your internet connection and try again.';
  }
  if (error instanceof SyntaxError || lower.includes('json')) {
    return 'The model returned truncated or invalid JSON for the 5-stage track. Please click Generate again.';
  }
  return msg || 'Could not generate a valid 5-stage track. Please try refining your prompt.';
};

const getAiClient = () => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || !String(apiKey).trim()) {
    const err = new Error(
      'Missing VITE_GEMINI_API_KEY in your .env file. Add your Gemini API key and restart `npm run dev` to use AI generation and the Study Mentor.'
    );
    err.code = 'MISSING_API_KEY';
    throw err;
  }
  return new GoogleGenAI({ apiKey: String(apiKey).trim() });
};

const withModelFallback = async (ai, runner) => {
  try {
    const result = await runner(PRIMARY_MODEL);
    return { result, modelUsed: PRIMARY_MODEL };
  } catch (primaryError) {
    if (!isModelFallbackError(primaryError)) {
      throw primaryError;
    }
    const result = await runner(FALLBACK_MODEL);
    return { result, modelUsed: FALLBACK_MODEL };
  }
};

export const generateCustomTrack = async (topicPrompt) => {
  const trimmed = String(topicPrompt || '').trim();
  if (!trimmed) {
    throw new Error('Enter a syllabus topic first (e.g., "Compiler Design").');
  }

  try {
    const ai = getAiClient();
    const { result: rawTrack, modelUsed } = await withModelFallback(ai, async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: `Generate a complete 5-stage progressive learning track for: "${trimmed}"`,
        config: {
          systemInstruction: TRACK_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: TRACK_RESPONSE_SCHEMA,
          temperature: 0.65,
          maxOutputTokens: 16384,
        },
      });
      const text = typeof response?.text === 'function' ? response.text() : response?.text;
      if (!text || !text.trim()) {
        throw new Error(`Model "${model}" returned an empty response.`);
      }
      return JSON.parse(text);
    });

    const validation = validateAndFixTrack({
      ...rawTrack,
      id: `${rawTrack?.id || trimmed}-${Date.now().toString(36).slice(-4)}`,
      isCustom: true,
      createdAt: new Date().toISOString(),
      promptSource: trimmed,
      modelUsed,
    });

    return {
      track: validation.track,
      fixes: validation.fixes,
      warnings: validation.warnings,
      minSolvableCosts: validation.minSolvableCosts,
      modelUsed,
    };
  } catch (error) {
    throw new Error(toFriendlyError(error), { cause: error });
  }
};

const formatCanvasSnapshot = (snapshot) => {
  if (!snapshot) return 'No live canvas state available yet.';
  const nodesText =
    snapshot.nodes && snapshot.nodes.length > 0
      ? snapshot.nodes
          .map(
            (n) =>
              `- ${n.label} (Tier ${n.tier}, $${n.cost}, cap ${n.capacity}${
                n.maxLoadLimit ? `, maxLoadLimit ${n.maxLoadLimit}` : ''
              }, load ${n.currentLoad}, ${n.isOverloaded ? 'OVERLOADED' : n.isActive ? 'ACTIVE' : 'UNLINKED'})`
          )
          .join('\n')
      : '- (Canvas is currently empty)';

  const edgesText =
    snapshot.edges && snapshot.edges.length > 0
      ? snapshot.edges.map((e) => `- ${e.sourceLabel} → ${e.targetLabel}`).join('\n')
      : '- (No cables wired yet)';

  const alertsText =
    snapshot.bottleneckAlerts && snapshot.bottleneckAlerts.length > 0
      ? snapshot.bottleneckAlerts.join('; ')
      : 'None';

  return `Active UI Mode: ${snapshot.uiMode}
Phase: ${snapshot.phase}
Remaining Budget: $${snapshot.budget} (started at $${snapshot.startingBudget})
Live Demand / Peak: ${snapshot.traffic} / ${snapshot.peakTraffic} ${snapshot.unit}
Total Active Capacity: ${snapshot.capacity} ${snapshot.unit}
Time Left: ${snapshot.timeLeft}s
Active Bottleneck Alerts: ${alertsText}
Placed Nodes (${snapshot.nodes?.length || 0}):
${nodesText}
Wired Connections (${snapshot.edges?.length || 0}):
${edgesText}`;
};

export const askAiTutor = async ({ levelConfig, canvasSnapshot, history = [], question }) => {
  const trimmed = String(question || '').trim();
  if (!trimmed) throw new Error('Type a question for the AI Study Mentor.');

  try {
    const ai = getAiClient();
    const theoryDigest = `Analogy: ${levelConfig.theory.analogy.title} — ${levelConfig.theory.analogy.summary}
Core Concept: ${levelConfig.theory.coreConcept.title} — ${levelConfig.theory.coreConcept.summary}
Components: ${levelConfig.nodeTypes.map((n) => `${n.label} (T${n.tier}, $${n.cost}, ${n.capacity} ${n.unit || levelConfig.trafficUnit}${n.maxLoadLimit ? `, limit ${n.maxLoadLimit}` : ''})`).join('; ')}
Bottleneck Rule: ${levelConfig.theory.bottleneckRule.threshold} — ${levelConfig.theory.bottleneckRule.summary}`;

    const systemInstruction = `You are a friendly, sharp Socratic AI Study Mentor inside an interactive CS systems simulator.
CURRENT STAGE:
- Subject: ${levelConfig.topic}
- Stage ${levelConfig.stage || 1}: ${levelConfig.title} (${levelConfig.difficulty})
- Objective: ${levelConfig.objective}
- Theory Summary:
${theoryDigest}

LIVE CANVAS STATE:
${formatCanvasSnapshot(canvasSnapshot)}

TUTORING RULES:
1. Ground every reply in the student's actual live canvas state (budget, placed nodes, unlinked nodes, cables, bottleneck alerts).
2. Use a Socratic style: guide them toward the insight with clear, concise explanations (2–5 short sentences or tight bullets). Never dump the full exact winning answer unless they explicitly ask for a recap after trying.
3. If Active UI Mode is QUIZ, NEVER directly reveal the letter/option of a checkpoint quiz question — help them reason from the theory instead.
4. Keep formatting crisp, friendly, and easy to scan in a compact side chat drawer.`;

    const recentHistory = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Mentor'}: ${m.text}`)
      .join('\n');

    const promptText = recentHistory
      ? `Recent conversation:\n${recentHistory}\n\nStudent: ${trimmed}`
      : `Student: ${trimmed}`;

    const { result: text, modelUsed } = await withModelFallback(ai, async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: promptText,
        config: {
          systemInstruction,
          temperature: 0.6,
          maxOutputTokens: 700,
        },
      });
      const out = typeof response?.text === 'function' ? response.text() : response?.text;
      if (!out || !out.trim()) {
        throw new Error('Mentor returned an empty reply.');
      }
      return out.trim();
    });

    return { text, modelUsed };
  } catch (error) {
    throw new Error(toFriendlyError(error), { cause: error });
  }
};
