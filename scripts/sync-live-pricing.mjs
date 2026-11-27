#!/usr/bin/env node
/**
 * TokenRig Live Pricing Sync (Zero Dependencies, Node 22 ESM)
 *
 * Fetches live LLM & embedding prices from:
 *   1) Primary:   https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json
 *   2) Secondary: https://openrouter.ai/api/v1/models
 *
 * Updates `llms`, `embeddings`, `pricingSource`, and `lastUpdated` in
 * `src/data/models-pricing.json` while preserving `gpus`, `localModelPresets`,
 * `quantizations`, `voice`, `mediaGen`, and `defaults`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRICING_PATH = path.join(ROOT, 'src', 'data', 'models-pricing.json');

const LITELLM_URL =
  'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/models';

const PROVIDER_CONFIG = [
  { prefix: 'openai/', provider: 'OpenAI', maxModels: 4, isOpenWeights: false },
  { prefix: 'anthropic/', provider: 'Anthropic', maxModels: 4, isOpenWeights: false },
  { prefix: 'google/', provider: 'Google', maxModels: 4, isOpenWeights: false },
  { prefix: 'deepseek/', provider: 'DeepSeek', maxModels: 2, isOpenWeights: false },
  { prefix: 'x-ai/', provider: 'xAI', maxModels: 2, isOpenWeights: false },
  { prefix: 'meta-llama/', provider: 'Meta (Hosted)', maxModels: 2, isOpenWeights: true },
  { prefix: 'qwen/', provider: 'Qwen (Hosted)', maxModels: 2, isOpenWeights: true },
];

const EXCLUDE_RE =
  /(:free|:extended|:nitro|:beta|:exacto|:thinking|:batch|preview|-exp\b|experimental|vision|image|banana|audio|realtime|tts|transcribe|whisper|guard|moderation|embed|codex|search|deep-research|multi-agent|omni|gemma|-\d{4}-\d{2}-\d{2}|-\d{4}$|-\d{6}$|@\d|\b0902\b|\b0813\b|\b0731\b|\b1017\b|\b0423\b)/i;

const TIER_ORDER = {
  frontier_reasoning: 0,
  flagship_general: 1,
  fast_mini: 2,
  open_weights_hosted: 3,
};

function roundPrice(n) {
  return Math.round(n * 10000) / 10000;
}

function isFinitePositive(n) {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

async function fetchJson(url, label) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'TokenRig-PricingSync/1.0 (+https://tokenrig.pages.dev)' },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    throw new Error(`${label} HTTP ${res.status} ${res.statusText}`);
  }
  return res.json();
}

function cleanDisplayName(rawName, providerLabel) {
  let name = String(rawName || '').trim();
  name = name.replace(/^(OpenAI|Anthropic|Google|DeepSeek|Meta|Qwen|xAI|SpaceXSI):\s*/i, '');
  name = name.replace(/\s*\([^)]*batch[^)]*\)\s*/gi, '').trim();
  if (!name) return providerLabel;
  return name;
}

function classifyTier(slug, providerCfg, inPer1M, outPer1M) {
  const s = slug.toLowerCase();
  if (providerCfg.isOpenWeights) return 'open_weights_hosted';
  if (/(?:^|[-.])(mini|nano|lite|flash|haiku|luna)(?:$|[-.])/.test(s) || (inPer1M <= 0.6 && outPer1M <= 3.0)) {
    return 'fast_mini';
  }
  if (/(?:^|[-.])(opus|astra|fable|o3|o4|reasoner|r1|neon)(?:$|[-.])/.test(s) || inPer1M >= 3.0 || outPer1M >= 15.0) {
    return 'frontier_reasoning';
  }
  return 'flagship_general';
}

function findLiteLlmEntry(liteMap, slug, providerLabel) {
  const directCandidates = [slug, slug.replace(/-(\d)\.(\d)/g, '-$1-$2')];
  if (providerLabel === 'DeepSeek' && /flash|chat/i.test(slug)) {
    directCandidates.push('deepseek-chat');
  }
  if (providerLabel === 'DeepSeek' && /pro|reason|r1/i.test(slug)) {
    directCandidates.push('deepseek-reasoner');
  }

  for (const cand of directCandidates) {
    const entry = liteMap[cand];
    if (
      entry &&
      entry.mode === 'chat' &&
      isFinitePositive(Number(entry.input_cost_per_token)) &&
      isFinitePositive(Number(entry.output_cost_per_token))
    ) {
      return entry;
    }
  }
  return null;
}

function deriveCacheAndBatch(slug, providerLabel, inputPer1M, outputPer1M, orModel, orBatchModel, liteEntry) {
  const liteIn = liteEntry ? Number(liteEntry.input_cost_per_token) * 1e6 : NaN;
  const liteOut = liteEntry ? Number(liteEntry.output_cost_per_token) * 1e6 : NaN;

  // Prefer LiteLLM direct rate only when it represents the same generation tier (within 2.5x of OpenRouter live price)
  const useLitePricing =
    isFinitePositive(liteIn) &&
    isFinitePositive(liteOut) &&
    Math.max(liteIn / inputPer1M, inputPer1M / liteIn) <= 2.5;

  const finalIn = roundPrice(useLitePricing ? liteIn : inputPer1M);
  const finalOut = roundPrice(useLitePricing ? liteOut : outputPer1M);

  // Cached input rate
  let cachedIn = NaN;
  if (useLitePricing && isFinitePositive(Number(liteEntry?.cache_read_input_token_cost))) {
    cachedIn = Number(liteEntry.cache_read_input_token_cost) * 1e6;
  } else if (isFinitePositive(Number(orModel?.pricing?.input_cache_read) * 1e6)) {
    cachedIn = Number(orModel.pricing.input_cache_read) * 1e6;
  } else {
    const defaultRatio = providerLabel === 'Anthropic' ? 0.10 : providerLabel === 'Meta (Hosted)' || providerLabel === 'Qwen (Hosted)' ? 0.50 : 0.25;
    cachedIn = finalIn * defaultRatio;
  }
  cachedIn = roundPrice(Math.min(finalIn, Math.max(0.001, cachedIn)));

  // Cache write rate
  let cacheWrite = NaN;
  if (useLitePricing && isFinitePositive(Number(liteEntry?.cache_creation_input_token_cost))) {
    cacheWrite = Number(liteEntry.cache_creation_input_token_cost) * 1e6;
  } else if (isFinitePositive(Number(orModel?.pricing?.input_cache_write) * 1e6)) {
    cacheWrite = Number(orModel.pricing.input_cache_write) * 1e6;
  } else {
    cacheWrite = providerLabel === 'Anthropic' ? finalIn * 1.25 : finalIn;
  }
  cacheWrite = roundPrice(Math.max(cachedIn, cacheWrite));

  // Batch discount %
  let batchDiscountPct = 50;
  if (useLitePricing && isFinitePositive(Number(liteEntry?.input_cost_per_token_batches))) {
    const bIn = Number(liteEntry.input_cost_per_token_batches) * 1e6;
    const pct = Math.round((1 - bIn / finalIn) * 100);
    if (Number.isFinite(pct) && pct >= 10 && pct <= 90) batchDiscountPct = pct;
  } else if (orBatchModel && isFinitePositive(Number(orBatchModel.pricing?.prompt) * 1e6)) {
    const bIn = Number(orBatchModel.pricing.prompt) * 1e6;
    const pct = Math.round((1 - bIn / finalIn) * 100);
    if (Number.isFinite(pct) && pct >= 10 && pct <= 90) batchDiscountPct = pct;
  } else if (providerLabel === 'xAI') {
    batchDiscountPct = 20;
  } else if (providerLabel === 'DeepSeek') {
    batchDiscountPct = 25;
  } else if (providerLabel === 'Meta (Hosted)' || providerLabel === 'Qwen (Hosted)') {
    batchDiscountPct = 40;
  }

  return {
    inputPer1M: finalIn,
    outputPer1M: finalOut,
    cachedInputPer1M: cachedIn,
    cacheWritePer1M: cacheWrite,
    batchDiscountPct,
  };
}

function buildCuratedLlms(liteMap, orModels) {
  const orById = new Map(orModels.map((m) => [m.id, m]));
  const curated = [];

  for (const cfg of PROVIDER_CONFIG) {
    const candidates = orModels.filter((m) => {
      if (!m?.id?.startsWith(cfg.prefix)) return false;
      const slug = m.id.slice(cfg.prefix.length);
      if (EXCLUDE_RE.test(m.id) || EXCLUDE_RE.test(slug)) return false;
      const in1M = Number(m.pricing?.prompt) * 1e6;
      const out1M = Number(m.pricing?.completion) * 1e6;
      const ctx = Number(m.context_length);
      return isFinitePositive(in1M) && isFinitePositive(out1M) && out1M <= 250 && Number.isFinite(ctx) && ctx >= 32768;
    });

    // Prefer distinct families (avoid keeping both "-pro" and base when identical pricing, or redundant older variants)
    const picked = [];
    const seenBase = new Set();
    const seenPriceName = new Set();

    for (const m of candidates) {
      if (picked.length >= cfg.maxModels) break;
      const slug = m.id.slice(cfg.prefix.length);
      const baseSlug = slug.replace(/-pro$/, '').replace(/-instruct$/, '');
      const in1M = Number(m.pricing.prompt) * 1e6;
      const out1M = Number(m.pricing.completion) * 1e6;
      const priceSig = `${in1M.toFixed(4)}:${out1M.toFixed(4)}`;

      // Skip "-pro" duplicate or exact same-price sibling within the same provider
      if (slug.endsWith('-pro') && seenPriceName.has(priceSig)) continue;
      if (seenBase.has(baseSlug) || seenPriceName.has(priceSig)) continue;

      const orBatch = orById.get(`${m.id}:batch`);
      const liteEntry = findLiteLlmEntry(liteMap, slug, cfg.provider);
      const rates = deriveCacheAndBatch(slug, cfg.provider, in1M, out1M, m, orBatch, liteEntry);
      const tier = classifyTier(slug, cfg, rates.inputPer1M, rates.outputPer1M);

      picked.push({
        id: slug,
        name: cleanDisplayName(m.name, cfg.provider),
        provider: cfg.provider,
        tier,
        inputPer1M: rates.inputPer1M,
        outputPer1M: rates.outputPer1M,
        cachedInputPer1M: rates.cachedInputPer1M,
        cacheWritePer1M: rates.cacheWritePer1M,
        batchDiscountPct: rates.batchDiscountPct,
        contextWindow: Math.round(Number(m.context_length)),
      });

      seenBase.add(baseSlug);
      seenPriceName.add(priceSig);
    }

    // Ensure tier diversity: if a provider has >= 2 candidates and missed fast_mini, replace last slot with best fast_mini candidate
    if (!cfg.isOpenWeights && cfg.maxModels >= 3 && !picked.some((p) => p.tier === 'fast_mini')) {
      const fastCand = candidates.find((m) => {
        const slug = m.id.slice(cfg.prefix.length);
        const in1M = Number(m.pricing.prompt) * 1e6;
        const out1M = Number(m.pricing.completion) * 1e6;
        return !picked.some((p) => p.id === slug) && classifyTier(slug, cfg, in1M, out1M) === 'fast_mini';
      });
      if (fastCand) {
        const slug = fastCand.id.slice(cfg.prefix.length);
        const in1M = Number(fastCand.pricing.prompt) * 1e6;
        const out1M = Number(fastCand.pricing.completion) * 1e6;
        const liteEntry = findLiteLlmEntry(liteMap, slug, cfg.provider);
        const rates = deriveCacheAndBatch(slug, cfg.provider, in1M, out1M, fastCand, orById.get(`${fastCand.id}:batch`), liteEntry);
        picked[picked.length - 1] = {
          id: slug,
          name: cleanDisplayName(fastCand.name, cfg.provider),
          provider: cfg.provider,
          tier: 'fast_mini',
          ...rates,
          contextWindow: Math.round(Number(fastCand.context_length)),
        };
      }
    }

    picked.sort((a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9) || b.inputPer1M - a.inputPer1M);
    curated.push(...picked);
  }

  return curated;
}

function buildUpdatedEmbeddings(liteMap, existingEmbeddings) {
  const embeddingTargets = [
    { id: 'text-embedding-3-small', liteKeys: ['text-embedding-3-small'], name: 'OpenAI text-embedding-3-small', provider: 'OpenAI', fallbackDims: 1536 },
    { id: 'text-embedding-3-large', liteKeys: ['text-embedding-3-large'], name: 'OpenAI text-embedding-3-large', provider: 'OpenAI', fallbackDims: 3072 },
    { id: 'gemini-embedding-001', liteKeys: ['gemini-embedding-001'], name: 'Google gemini-embedding-001', provider: 'Google', fallbackDims: 3072 },
    { id: 'gemini-embedding-2', liteKeys: ['gemini-embedding-2'], name: 'Google gemini-embedding-2', provider: 'Google', fallbackDims: 3072 },
    { id: 'cohere-embed-v4', liteKeys: ['cohere.embed-v4:0', 'embed-v4.0'], name: 'Cohere Embed v4', provider: 'Cohere', fallbackDims: 1536 },
    { id: 'amazon-titan-embed-v2', liteKeys: ['amazon.titan-embed-text-v2:0'], name: 'Amazon Titan Embed Text v2', provider: 'AWS Bedrock', fallbackDims: 1024 },
  ];

  const out = [];
  for (const target of embeddingTargets) {
    let matched = null;
    for (const k of target.liteKeys) {
      if (liteMap[k] && isFinitePositive(Number(liteMap[k].input_cost_per_token))) {
        matched = liteMap[k];
        break;
      }
    }
    const existing = existingEmbeddings.find((e) => e.id === target.id);
    if (matched) {
      const costPer1M = roundPrice(Number(matched.input_cost_per_token) * 1e6);
      const dims = Number(matched.output_vector_size) > 0 ? Math.round(Number(matched.output_vector_size)) : (existing?.dimensions ?? target.fallbackDims);
      out.push({
        id: target.id,
        name: target.name,
        provider: target.provider,
        costPer1M,
        dimensions: dims,
      });
    } else if (existing) {
      out.push(existing);
    }
  }

  for (const prev of existingEmbeddings) {
    if ((prev.id === 'voyage-3-large' || prev.id === 'bge-m3-hosted') && !out.some((e) => e.id === prev.id)) {
      const liteMatch = liteMap[prev.id];
      if (liteMatch && isFinitePositive(Number(liteMatch.input_cost_per_token))) {
        out.push({ ...prev, costPer1M: roundPrice(Number(liteMatch.input_cost_per_token) * 1e6) });
      } else {
        out.push(prev);
      }
    }
  }

  return out;
}

function validateOutput(llms, embeddings) {
  if (!Array.isArray(llms) || llms.length < 12) {
    throw new Error(`Validation failed: expected >= 12 valid LLMs, got ${llms?.length ?? 0}`);
  }
  const requiredTiers = ['frontier_reasoning', 'flagship_general', 'fast_mini', 'open_weights_hosted'];
  for (const t of requiredTiers) {
    if (!llms.some((m) => m.tier === t)) {
      throw new Error(`Validation failed: missing required tier '${t}' in curated LLMs`);
    }
  }
  for (const m of llms) {
    for (const field of ['inputPer1M', 'outputPer1M', 'cachedInputPer1M', 'cacheWritePer1M', 'contextWindow']) {
      if (!isFinitePositive(m[field])) {
        throw new Error(`Validation failed: invalid ${field} on ${m.id}: ${m[field]}`);
      }
    }
    if (!Number.isFinite(m.batchDiscountPct) || m.batchDiscountPct < 0 || m.batchDiscountPct > 95) {
      throw new Error(`Validation failed: invalid batchDiscountPct on ${m.id}: ${m.batchDiscountPct}`);
    }
  }
  if (!Array.isArray(embeddings) || embeddings.length < 4) {
    throw new Error(`Validation failed: expected >= 4 embeddings, got ${embeddings?.length ?? 0}`);
  }
  for (const e of embeddings) {
    if (!isFinitePositive(e.costPer1M) || !isFinitePositive(e.dimensions)) {
      throw new Error(`Validation failed: invalid embedding entry ${e.id}`);
    }
  }
}

async function main() {
  const existing = JSON.parse(fs.readFileSync(PRICING_PATH, 'utf8'));
  const [liteMap, orPayload] = await Promise.all([
    fetchJson(LITELLM_URL, 'LiteLLM'),
    fetchJson(OPENROUTER_URL, 'OpenRouter'),
  ]);

  const orModels = Array.isArray(orPayload?.data) ? orPayload.data : [];
  if (!liteMap || typeof liteMap !== 'object' || orModels.length < 50) {
    throw new Error('Aborting: live feeds returned malformed or incomplete catalogs.');
  }

  const nextLlms = buildCuratedLlms(liteMap, orModels);
  const nextEmbeddings = buildUpdatedEmbeddings(liteMap, existing.embeddings || []);
  validateOutput(nextLlms, nextEmbeddings);

  const nextSource = 'Live Synced (LiteLLM + OpenRouter)';
  const dataChanged =
    JSON.stringify(existing.llms) !== JSON.stringify(nextLlms) ||
    JSON.stringify(existing.embeddings) !== JSON.stringify(nextEmbeddings) ||
    existing.pricingSource !== nextSource;

  const forceDate = process.argv.includes('--force-date');
  if (!dataChanged && !forceDate) {
    console.log(`No live pricing changes detected (${nextLlms.length} LLMs, ${nextEmbeddings.length} embeddings). File untouched.`);
    return;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const updated = {
    lastUpdated: todayIso,
    pricingSource: nextSource,
    defaults: existing.defaults,
    llms: nextLlms,
    gpus: existing.gpus,
    localModelPresets: existing.localModelPresets,
    quantizations: existing.quantizations,
    embeddings: nextEmbeddings,
    voice: existing.voice,
    mediaGen: existing.mediaGen,
  };

  fs.writeFileSync(PRICING_PATH, JSON.stringify(updated, null, 2) + '\n', 'utf8');
  console.log(
    `Synced ${nextLlms.length} LLMs and ${nextEmbeddings.length} embeddings into src/data/models-pricing.json (lastUpdated=${todayIso}).`
  );
}

main().catch((err) => {
  console.error('[sync-live-pricing ERROR]', err?.message || err);
  process.exit(1);
});
