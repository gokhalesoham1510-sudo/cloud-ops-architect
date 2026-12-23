const VALID_COLORS = new Set([
  'cyan',
  'purple',
  'amber',
  'orange',
  'emerald',
  'blue',
  'rose',
  'indigo',
]);

const VALID_DIFFICULTIES = new Set(['Beginner', 'Intermediate', 'Advanced']);

const COLOR_FALLBACK_ORDER = ['cyan', 'purple', 'amber', 'emerald', 'indigo', 'orange', 'rose', 'blue'];

const toSlug = (str, fallback = 'custom-lab') => {
  const cleaned = String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
};

const toSnake = (str, fallback = 'node') => {
  const cleaned = String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return cleaned || fallback;
};

const clampInt = (val, min, max, fallback) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
};

const asNonEmptyString = (val, fallback) => {
  if (typeof val === 'string' && val.trim().length > 0) return val.trim();
  return fallback;
};

const asStringArray = (val, fallbackArr) => {
  if (!Array.isArray(val)) return fallbackArr;
  const cleaned = val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : fallbackArr;
};

const roundUpToTen = (num) => Math.ceil(num / 10) * 10;

/**
 * Computes the minimum cost required to build a valid, fully-linked topology
 * with active capacity >= peakTraffic and zero maxLoadLimit overloads.
 * Matches GameCanvas.jsx evaluateArchitecture rules.
 */
export const findMinimumSolvableCost = (nodeTypes, peakTraffic) => {
  const tiers = [...new Set(nodeTypes.map((nt) => nt.tier))].sort((a, b) => a - b);
  if (tiers.length < 2) return null;

  // Representative per tier: evaluate each tier's cheapest/first node definition
  const tierNodes = tiers.map((t) => nodeTypes.filter((nt) => nt.tier === t));

  const isFeasible = (counts, chosen) => {
    let totalCap = 0;
    for (let i = 0; i < chosen.length; i++) {
      totalCap += counts[i] * chosen[i].capacity;
    }
    if (totalCap < peakTraffic) return false;

    for (let i = 0; i < chosen.length - 1; i++) {
      const src = chosen[i];
      const tgt = chosen[i + 1];
      const cSrc = counts[i];
      const cTgt = counts[i + 1];
      const maxOut = src.maxOutputs > 0 ? src.maxOutputs : 1;

      // Every upstream node must have enough ports to connect or share downstream
      // With each source needing >= 1 outgoing edge and target needing >= 1 incoming edge:
      // Minimum needed ports depends on connecting all targets to some source.
      if (cTgt > cSrc * maxOut) return false;

      // Bottleneck check on target tier (matches exact integer bin packing when maxOut === 1)
      if (typeof tgt.maxLoadLimit === 'number' && tgt.maxLoadLimit > 0) {
        if (maxOut === 1) {
          const perTargetMax = Math.floor(tgt.maxLoadLimit / src.capacity);
          if (perTargetMax < 1) return false;
          if (cTgt < Math.ceil(cSrc / perTargetMax)) return false;
        } else {
          if (cSrc * src.capacity > cTgt * tgt.maxLoadLimit) return false;
        }
      }
    }
    return true;
  };

  let best = null;

  const searchTier = (tierIdx, counts, chosen, costSoFar) => {
    if (best !== null && costSoFar >= best.cost) return;

    if (tierIdx === tiers.length) {
      if (isFeasible(counts, chosen)) {
        best = { cost: costSoFar, counts: [...counts], chosen: [...chosen] };
      }
      return;
    }

    const candidates = tierNodes[tierIdx];
    const maxCount = tierIdx === 0 ? 6 : tierIdx === 1 ? 8 : 6;
    for (const nt of candidates) {
      for (let c = 1; c <= maxCount; c++) {
        const nextCost = costSoFar + c * nt.cost;
        if (best !== null && nextCost >= best.cost) break;
        counts.push(c);
        chosen.push(nt);
        searchTier(tierIdx + 1, counts, chosen, nextCost);
        counts.pop();
        chosen.pop();
      }
    }
  };

  searchTier(0, [], [], 0);
  return best;
};

/**
 * Validates and auto-fixes any AI-generated or imported level JSON so it strictly
 * conforms to the universal presetLevels.js schema and is mathematically solvable.
 *
 * Returns { isValid, level, fixes, warnings, minSolvableCost }.
 */
export const validateAndFixLevel = (rawLevel) => {
  const fixes = [];
  const warnings = [];

  if (!rawLevel || typeof rawLevel !== 'object') {
    throw new Error('Generated level payload is not a valid JSON object.');
  }

  // 1. Validate & normalize nodeTypes
  if (!Array.isArray(rawLevel.nodeTypes) || rawLevel.nodeTypes.length < 2) {
    throw new Error('Level must contain at least 2 nodeTypes to form a connectable topology.');
  }

  let rawNodes = rawLevel.nodeTypes.filter((n) => n && typeof n === 'object');
  if (rawNodes.length < 2) {
    throw new Error('Level must contain at least 2 valid nodeType objects.');
  }
  if (rawNodes.length > 3) {
    rawNodes = rawNodes
      .slice()
      .sort((a, b) => (Number(a.tier) || 1) - (Number(b.tier) || 1))
      .slice(0, 3);
    fixes.push('Trimmed nodeTypes to 3 tiers to match canvas layout.');
  }

  const usedTypeIds = new Set();
  const normalizedNodes = rawNodes.map((nt, idx) => {
    let typeId = toSnake(nt.typeId || nt.label, `node_${idx + 1}`);
    if (usedTypeIds.has(typeId)) {
      typeId = `${typeId}_${idx + 1}`;
      fixes.push(`Deduplicated duplicate typeId to "${typeId}".`);
    }
    usedTypeIds.add(typeId);

    const rawTier = Number(nt.tier);
    const tier = Number.isFinite(rawTier) && rawTier >= 1 ? Math.round(rawTier) : idx + 1;
    if (tier !== rawTier) {
      fixes.push(`Normalized tier for "${typeId}" to ${tier}.`);
    }

    const rawCost = Number(nt.cost);
    const cost = Number.isFinite(rawCost) && rawCost > 0 ? Math.max(20, Math.round(rawCost)) : 80;
    if (cost !== rawCost) {
      fixes.push(`Adjusted invalid cost for "${typeId}" to $${cost}.`);
    }

    const rawCap = Number(nt.capacity);
    const capacity = Number.isFinite(rawCap) && rawCap > 0 ? Math.max(25, Math.round(rawCap)) : 120;
    if (capacity !== rawCap) {
      fixes.push(`Adjusted invalid capacity for "${typeId}" to ${capacity}.`);
    }

    const color =
      typeof nt.color === 'string' && VALID_COLORS.has(nt.color.toLowerCase())
        ? nt.color.toLowerCase()
        : COLOR_FALLBACK_ORDER[idx % COLOR_FALLBACK_ORDER.length];

    const label = asNonEmptyString(nt.label, `Tier ${tier} Node`);
    const icon = asNonEmptyString(nt.icon, tier === 1 ? '🧭' : tier === 2 ? '⚡' : '🗄️');
    const unit = asNonEmptyString(nt.unit || rawLevel.trafficUnit, 'RPS').toUpperCase().slice(0, 6);
    const shortRole = asNonEmptyString(
      nt.shortRole,
      `Processes ${capacity} ${unit} at Tier ${tier}.`
    );

    const out = {
      typeId,
      label,
      icon,
      color,
      cost,
      capacity,
      tier,
      maxOutputs: Number.isFinite(Number(nt.maxOutputs)) ? Math.round(Number(nt.maxOutputs)) : undefined,
      unit,
      shortRole,
    };

    if (nt.maxLoadLimit !== undefined && nt.maxLoadLimit !== null && nt.maxLoadLimit !== '') {
      const lim = Number(nt.maxLoadLimit);
      if (Number.isFinite(lim) && lim > 0) {
        out.maxLoadLimit = Math.round(lim);
      } else {
        fixes.push(`Removed invalid maxLoadLimit (${nt.maxLoadLimit}) from "${label}".`);
      }
    }

    return out;
  });

  // 2. Enforce strictly sequential tiers: 1, 2, (optional 3) without skipped tiers
  normalizedNodes.sort((a, b) => a.tier - b.tier);
  const uniqueTiers = [...new Set(normalizedNodes.map((n) => n.tier))].sort((a, b) => a - b);

  // If multiple nodes somehow share a tier and we only have 1 tier total, spread them sequentially
  if (uniqueTiers.length === 1) {
    normalizedNodes.forEach((n, idx) => {
      n.tier = idx + 1;
    });
    fixes.push('Assigned sequential tiers (1, 2, ...) because all nodes shared one tier.');
  } else {
    const remap = new Map();
    uniqueTiers.forEach((oldTier, idx) => {
      remap.set(oldTier, idx + 1);
    });
    let remappedAny = false;
    normalizedNodes.forEach((n) => {
      const newTier = remap.get(n.tier);
      if (newTier !== n.tier) {
        n.tier = newTier;
        remappedAny = true;
      }
    });
    if (remappedAny) {
      fixes.push(`Remapped skipped/offset tiers [${uniqueTiers.join(', ')}] to sequential tiers [${[...remap.values()].join(', ')}].`);
    }
  }

  const finalTiers = [...new Set(normalizedNodes.map((n) => n.tier))].sort((a, b) => a - b);
  const highestTier = finalTiers[finalTiers.length - 1];

  // 3. Enforce maxOutputs & validate maxLoadLimit relative to upstream capacity
  normalizedNodes.forEach((node) => {
    if (node.tier === highestTier) {
      node.maxOutputs = 0;
    } else if (!Number.isFinite(node.maxOutputs) || node.maxOutputs < 1 || node.maxOutputs > 4) {
      node.maxOutputs = node.tier === 1 ? 3 : 1;
    }

    if (node.tier === 1 && typeof node.maxLoadLimit === 'number') {
      delete node.maxLoadLimit;
      fixes.push(`Removed maxLoadLimit from Tier 1 node "${node.label}" (entry tier has no incoming feeders).`);
    } else if (node.tier > 1 && typeof node.maxLoadLimit === 'number') {
      const prevTierNodes = normalizedNodes.filter((n) => n.tier === node.tier - 1);
      const minUpstream = prevTierNodes.length
        ? Math.min(...prevTierNodes.map((n) => n.capacity))
        : 0;
      if (minUpstream > 0 && node.maxLoadLimit < minUpstream) {
        const raised = roundUpToTen(Math.ceil(minUpstream * 1.1));
        fixes.push(
          `Raised "${node.label}" maxLoadLimit from ${node.maxLoadLimit} to ${raised} so at least 1 upstream node can connect safely.`
        );
        node.maxLoadLimit = raised;
      }
    }
  });

  // 4. Normalize traffic, duration, and identity fields
  const trafficUnit = asNonEmptyString(rawLevel.trafficUnit || normalizedNodes[0].unit, 'RPS')
    .toUpperCase()
    .slice(0, 6);
  const durationSeconds = clampInt(rawLevel.durationSeconds, 30, 180, 60);
  const baseTraffic = clampInt(rawLevel.baseTraffic, 20, 5000, 100);
  let peakTraffic = clampInt(rawLevel.peakTraffic, baseTraffic + 100, 10000, Math.max(baseTraffic + 300, 750));

  const title = asNonEmptyString(rawLevel.title, 'Custom Architecture Lab').replace(
    /^level\s*\d+\s*[:\-–]\s*/i,
    ''
  );
  const topic = asNonEmptyString(rawLevel.topic, 'Custom Systems');
  const difficulty = VALID_DIFFICULTIES.has(rawLevel.difficulty)
    ? rawLevel.difficulty
    : 'Intermediate';
  const accentColor =
    typeof rawLevel.accentColor === 'string' && VALID_COLORS.has(rawLevel.accentColor.toLowerCase())
      ? rawLevel.accentColor.toLowerCase()
      : normalizedNodes[normalizedNodes.length - 1].color;

  const id = toSlug(rawLevel.id || `${topic}-${title}`, `custom-${Date.now()}`);

  // 5. Solvability check & budget auto-buffer (+25%)
  let solution = findMinimumSolvableCost(normalizedNodes, peakTraffic);
  if (!solution) {
    // Fallback if AI generated unrealistic peakTraffic relative to node capacities
    const singleChainCap = finalTiers.reduce((acc, t) => {
      const first = normalizedNodes.find((n) => n.tier === t);
      return acc + (first ? first.capacity : 0);
    }, 0);
    const adjustedPeak = Math.max(baseTraffic + 100, roundUpToTen(Math.round(singleChainCap * 1.4)));
    fixes.push(
      `Scaled peakTraffic from ${peakTraffic} to ${adjustedPeak} ${trafficUnit} to keep the topology solvable.`
    );
    peakTraffic = adjustedPeak;
    solution = findMinimumSolvableCost(normalizedNodes, peakTraffic);
  }

  const rawBudget = Number(rawLevel.budget);
  let budget = Number.isFinite(rawBudget) && rawBudget > 0 ? Math.round(rawBudget) : 0;
  const minSolvableCost = solution ? solution.cost : normalizedNodes.reduce((s, n) => s + n.cost, 0);

  if (budget < minSolvableCost) {
    const bufferedBudget = roundUpToTen(Math.ceil(minSolvableCost * 1.25));
    fixes.push(
      `Increased budget from $${budget} to $${bufferedBudget} (+25% buffer over $${minSolvableCost} minimum solvable cost).`
    );
    budget = bufferedBudget;
  } else if (budget === 0) {
    budget = roundUpToTen(Math.ceil(minSolvableCost * 1.25));
  }

  if (budget > minSolvableCost * 3) {
    warnings.push(
      `Budget ($${budget}) is very generous relative to minimum solvable cost ($${minSolvableCost}).`
    );
  }

  // 6. Validate and enrich 4-tab Theory Deck
  const rawTheory = rawLevel.theory && typeof rawLevel.theory === 'object' ? rawLevel.theory : {};
  const rawAnalogy = rawTheory.analogy || {};
  const rawCore = rawTheory.coreConcept || {};
  const rawGuide = rawTheory.componentsGuide || {};
  const rawBottleneck = rawTheory.bottleneckRule || {};

  const guideItemsById = new Map();
  if (Array.isArray(rawGuide.items)) {
    rawGuide.items.forEach((item) => {
      if (item && typeof item === 'object' && usedTypeIds.has(item.typeId)) {
        guideItemsById.set(item.typeId, {
          typeId: item.typeId,
          role: asNonEmptyString(item.role, `Tier component`),
          tradeoff: asNonEmptyString(item.tradeoff, 'Balance cost against capacity and downstream load.'),
        });
      }
    });
  }
  const componentsGuideItems = normalizedNodes.map((node) => {
    if (guideItemsById.has(node.typeId)) return guideItemsById.get(node.typeId);
    fixes.push(`Added missing componentsGuide entry for "${node.label}".`);
    return {
      typeId: node.typeId,
      role: `Tier ${node.tier} ${node.label}`,
      tradeoff: `Costs $${node.cost} for ${node.capacity} ${node.unit} capacity${
        node.maxLoadLimit ? ` with a strict ${node.maxLoadLimit} ${node.unit} load limit.` : '.'
      }`,
    };
  });

  const bottleneckNode = normalizedNodes.find((n) => typeof n.maxLoadLimit === 'number');
  const defaultThreshold = bottleneckNode
    ? `${bottleneckNode.label} load > ${bottleneckNode.maxLoadLimit} ${trafficUnit}`
    : `Demand (${peakTraffic} ${trafficUnit}) > Active Capacity for > 5 seconds`;

  const theory = {
    analogy: {
      title: asNonEmptyString(rawAnalogy.title, `Understanding ${title}`),
      summary: asNonEmptyString(
        rawAnalogy.summary,
        `Think of ${title} like a coordinated multi-stage assembly line where every stage must match incoming demand.`
      ),
      details: asStringArray(rawAnalogy.details, [
        `Incoming work enters at Tier 1 (${normalizedNodes[0].label}) and is routed cleanly toward downstream specialists.`,
        `Each tier adds capacity only when fully connected from top to bottom.`,
      ]),
      keyTakeaway: asNonEmptyString(
        rawAnalogy.keyTakeaway,
        `Balanced routing across every tier prevents congestion and wasted budget.`
      ),
    },
    coreConcept: {
      title: asNonEmptyString(rawCore.title, `How ${title} Works`),
      summary: asNonEmptyString(
        rawCore.summary,
        `A structured ${finalTiers.length}-tier architecture separating routing, buffering/processing, and core execution.`
      ),
      details: asStringArray(rawCore.details, [
        `Connect Tier 1 → Tier ${finalTiers.length} cleanly so demand flows end-to-end without idle hardware.`,
        `Scale horizontally whenever demand approaches a single component's throughput or fan-out ceiling.`,
      ]),
      keyTakeaway: asNonEmptyString(
        rawCore.keyTakeaway,
        `Strict tier-to-tier wiring turns independent nodes into a resilient end-to-end pipeline.`
      ),
    },
    componentsGuide: {
      title: asNonEmptyString(rawGuide.title, 'Component Roles & Cost Trade-offs'),
      summary: asNonEmptyString(
        rawGuide.summary,
        `Review each node's cost, capacity, and optional bottleneck limit before building.`
      ),
      items: componentsGuideItems,
      keyTakeaway: asNonEmptyString(
        rawGuide.keyTakeaway,
        `Minimum solvable build costs approximately $${minSolvableCost} — your $${budget} budget leaves room to optimize.`
      ),
    },
    bottleneckRule: {
      title: asNonEmptyString(rawBottleneck.title, 'Capacity & Bottleneck Threshold'),
      summary: asNonEmptyString(
        rawBottleneck.summary,
        `Overloading total capacity or exceeding a node's maxLoadLimit starts a 5-second SLA crash countdown.`
      ),
      threshold: asNonEmptyString(rawBottleneck.threshold, defaultThreshold),
      whyItHappens: asStringArray(rawBottleneck.whyItHappens, [
        `When demand exceeds available processing capacity, queues back up and latency spikes past SLA thresholds.`,
        `Unbalanced fan-in concentrates load on a single constrained node instead of spreading it across siblings.`,
      ]),
      prevention: asNonEmptyString(
        rawBottleneck.prevention,
        `Keep active capacity above ${peakTraffic} ${trafficUnit}${
          bottleneckNode
            ? ` and distribute feeders so every ${bottleneckNode.label} stays ≤ ${bottleneckNode.maxLoadLimit} ${trafficUnit}.`
            : '.'
        }`
      ),
    },
  };

  const level = {
    id,
    topic,
    title,
    difficulty,
    budget,
    durationSeconds,
    baseTraffic,
    peakTraffic,
    trafficUnit,
    accentColor,
    storyBriefing: asNonEmptyString(
      rawLevel.storyBriefing,
      `Your ${topic} stack is facing a surge up to ${peakTraffic} ${trafficUnit}. Design a resilient topology within $${budget} to survive ${durationSeconds} seconds!`
    ),
    objective: asNonEmptyString(
      rawLevel.objective,
      `Build a complete ${finalTiers.length}-tier architecture delivering ≥ ${peakTraffic} ${trafficUnit} within $${budget}${
        bottleneckNode
          ? ` while keeping every ${bottleneckNode.label} ≤ ${bottleneckNode.maxLoadLimit} ${trafficUnit}.`
          : '.'
      }`
    ),
    hint: asNonEmptyString(
      rawLevel.hint,
      `Plan a complete Tier 1 → Tier ${finalTiers.length} path delivering at least ${peakTraffic} ${trafficUnit}${
        bottleneckNode ? ` and split load across multiple ${bottleneckNode.label} nodes.` : '.'
      }`
    ),
    learningOutcomes: asStringArray(rawLevel.learningOutcomes, [
      `Understand how ${title} coordinates work across ${finalTiers.length} architectural tiers.`,
      `Balance component costs against throughput capacity under a $${budget} budget.`,
      `Diagnose and eliminate overload bottlenecks using live utilization bars.`,
    ]),
    theory,
    nodeTypes: normalizedNodes,
  };

  // Preserve custom metadata if already attached
  if (rawLevel.isCustom) level.isCustom = true;
  if (rawLevel.createdAt) level.createdAt = rawLevel.createdAt;
  if (rawLevel.promptSource) level.promptSource = rawLevel.promptSource;
  if (rawLevel.modelUsed) level.modelUsed = rawLevel.modelUsed;

  return {
    isValid: true,
    level,
    fixes,
    warnings,
    minSolvableCost,
  };
};

/**
 * Strips runtime/custom metadata so exported JSON can be pasted directly into presetLevels.js.
 */
export const stripForExport = (level) => {
  const clean = { ...level };
  delete clean.isCustom;
  delete clean.createdAt;
  delete clean.promptSource;
  delete clean.modelUsed;
  return clean;
};
