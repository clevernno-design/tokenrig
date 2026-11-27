# Project Rules: AI FinOps & GPU Static Calculator Hub

## Architecture & Hosting Constraints
- Framework: Astro (latest stable) with `output: 'static'` strictly enforced. Zero SSR, zero server endpoints, zero databases, zero external runtime API calls.
- Styling: Tailwind CSS with a clean, dark-mode-first technical aesthetic (high contrast, tabular-nums for all financial and hardware figures, slate/zinc neutrals, emerald/cyan accents).
- Target Host: Cloudflare Pages (`npm run build` -> output directory `dist/`).
- Language: All visible UI copy, labels, headings, formulas, FAQs, metadata, and URL slugs MUST be written in natural, technical US English.

## Single Source of Truth (Strict)
- NEVER hardcode LLM token prices, GPU hourly rates, VRAM specs, memory bandwidth, or affiliate URLs inside individual calculator pages.
- Every calculator MUST import pricing/hardware data from `src/data/models-pricing.json` and monetization CTAs from `src/data/affiliates.json`.
- Every calculator MUST also allow users to toggle a "Custom Rate" override so tools stay useful even when users have private enterprise pricing.

## Mathematical Safety & Client-Side Quality
- All calculations execute 100% client-side in clean, typed vanilla TypeScript/JavaScript (`<script>` modules).
- Sanitize every numeric input: clamp negatives to `0` (unless mathematically valid), prevent division by zero, and never allow `NaN`, `Infinity`, `-Infinity`, or `undefined` to render in the DOM.
- Format currency cleanly (`$0.0042` for micro-costs under $0.10, `$1,240.50` for larger figures) and use `font-variant-numeric: tabular-nums` on every result block.
- Include a "Share Scenario" button on every calculator that serializes current input values into URL query parameters (`?model=...&tokens=...`) and restores them on page load.

## SEO, Schema & Monetization Structure
- Every calculator page MUST use the shared `CalculatorLayout.astro` and contain:
  1. Single `<h1>` matching primary search intent + concise 1-sentence value prop.
  2. Interactive calculator above the fold (inputs left, live results + visual breakdown bar right).
  3. Contextual Affiliate Recommendation card immediately below results (pulled from `affiliates.json`, using `rel="sponsored noopener noreferrer"` and a subtle FTC disclosure).
  4. "Transparent Formula & Methodology" section explaining the exact math.
  5. 4 concise, high-intent FAQs rendered in HTML AND mirrored in valid `FAQPage` + `SoftwareApplication` JSON-LD schema.
  6. Internal "Related Calculators" grid linking to 3 sibling tools in the same cluster.

## Verification & Definition of Done
- No agent may mark a task complete without passing `npm run build` with 0 errors.
- No calculator is approved until an independent verifier agent inspects it via `/browser` on both Desktop (1440x900) and Mobile (375x812) with 0 console errors, 0 horizontal overflow, and verified edge-case inputs.

---

## Phase 2 Shared Technical Contract

### 1. Calculator File Paths & Exact Slugs
Create each calculator at `src/pages/tools/<slug>.astro` matching its exact `slug` in `src/data/calculators-registry.ts`:
- **Cluster 1 (`llm-agents`)**: `multi-turn-agent-cost`, `prompt-caching-savings`, `multi-model-routing-savings`, `batch-api-vs-realtime`, `local-token-cost-estimator`
- **Cluster 2 (`local-hardware`)**: `local-llm-vram-calculator`, `local-llm-tokens-per-second`, `buy-gpu-vs-cloud-roi`, `multi-gpu-psu-electricity`, `model-ssd-download-calculator`
- **Cluster 3 (`cloud-rag`)**: `cloud-gpu-ondemand-vs-spot`, `lora-qlora-finetuning-cost`, `idle-gpu-waste-simulator`, `vector-db-ram-sizing`, `rag-embeddings-indexing-cost`
- **Cluster 4 (`saas-agency`)**: `ai-saas-gross-margin`, `unlimited-ai-plan-limits`, `voice-ai-cost-per-minute`, `automation-proposal-roi`, `bulk-image-video-gen-budget`

### 2. Exact Exported TypeScript Signatures (`src/lib/math.ts`)
Import from `src/pages/tools/<slug>.astro` client `<script>` blocks via `../../lib/math`:

```ts
export type QueryStateMap = Record<string, string | number | boolean>;

export interface AffiliateCardPayload {
  category: string;
  partnerName: string;
  badge: string;
  headline: string;
  description: string;
  ctaLabel: string;
  url: string;
  secondaryPartner?: {
    partnerName: string;
    ctaLabel: string;
    url: string;
  };
}

export interface EmbeddedAffiliateData {
  defaultCard: AffiliateCardPayload;
  triggers: Record<string, AffiliateCardPayload>;
}

// Sanitizers & Safe Math (never return non-finite numbers)
export function sanitizeNum(value: unknown, fallback?: number): number;
export function clampNonNeg(value: unknown, fallback?: number): number;
export function clampRange(value: unknown, min: number, max: number, fallback?: number): number;
export function safeDiv(numerator: unknown, denominator: unknown, fallback?: number): number;

// Formatters
export function formatCurrency(value: unknown): string; // "$0.00" at 0; "$0.0042" for 0 < |v| < 0.10; "$1,240.50" for |v| >= 0.10; preserves "-"
export function formatNumber(value: unknown, decimals?: number): string;
export function formatCompact(value: unknown, decimals?: number): string;
export function formatPercent(value: unknown, decimals?: number): string; // Pass 0-100 percentage points (e.g. 42.5 -> "42.5%"), NOT 0-1 ratio
export function formatDuration(seconds: unknown): string;

// URL Query State & Share Scenario
export function readQueryState<T extends QueryStateMap>(defaults: T): T;
export function writeQueryState(state: QueryStateMap): string;
export function bindShareButton(getState: () => QueryStateMap, buttonSelector?: string): void; // Defaults to '#share-scenario-btn'

// Contextual Affiliate Switcher
export function setAffiliateTrigger(triggerKey: string | null): void; // Pass 'vram_exceeded', 'budget_vps', or null to restore page default
```

### 3. `CalculatorLayout.astro` Props, Slots & Built-In DOM Attributes
Import via `import CalculatorLayout from '../../layouts/CalculatorLayout.astro';`.

**Props:**
```ts
export interface FAQItem {
  question: string;
  answer: string;
}

export interface Props {
  slug: string; // Exact slug from calculators-registry.ts
  faqs: Array<FAQItem>; // 4 concise, high-intent FAQs (rendered in HTML + mirrored in SoftwareApplication + FAQPage JSON-LD)
  titleOverride?: string;
  descriptionOverride?: string;
}
```

**Named Slots:**
- `slot="inputs"`: Rendered in the left column (`lg:col-span-7`) **already inside** a dark card container (`rounded-xl border border-zinc-800 bg-zinc-900/75 p-4 sm:p-5 min-w-0`). Do NOT wrap the entire slot in a duplicate outer card border. Always include a **"Custom Rate" override** toggle/inputs.
- `slot="results"`: Rendered in the right column (`lg:col-span-5`) **already inside** a dark card container (`rounded-xl border border-zinc-800 bg-zinc-900/90 p-4 tabular-nums min-w-0`). Include live primary KPI, compact secondary metrics, and a visual breakdown bar.
- `slot="formula"`: Rendered below the fold inside `#methodology` ("Transparent Formula & Methodology").

**Built-In Interactive DOM Hooks (Rendered Automatically by `CalculatorLayout.astro`):**
- `#share-scenario-btn` (contains `<span data-share-label>Share Scenario</span>`) — bind with `bindShareButton(() => getState())`.
- `[data-affiliate-card]` (with `data-default-category` and `data-active-trigger`), containing:
  - `[data-affiliate-badge]`
  - `[data-affiliate-headline]`
  - `[data-affiliate-description]`
  - `[data-affiliate-link]` (with `rel="sponsored noopener noreferrer"` and child `[data-affiliate-cta-text]`)
  - `[data-affiliate-secondary-link]` (with `rel="sponsored noopener noreferrer"` and child `[data-affiliate-secondary-text]`)
  - `<script type="application/json" id="affiliate-triggers-data">` (embeds `{ defaultCard, triggers }` from `affiliates.json` so `setAffiliateTrigger(...)` needs zero hardcoded URLs).

### 4. Centralized Data Schemas

#### `src/data/models-pricing.json`
- `lastUpdated`: `"2026-11-27"`
- `defaults`: `{ electricityKwhUSD, stripeFeePct, stripeFixedFeeUSD, psuHeadroomPct, cpuSystemWatts, workstationBaseUSD, nvmeHeadroomPct, managedVectorRamPerGbMonthUSD, selfHostedVpsRamPerGbMonthUSD }`
- `llms` (14 models: `o3`, `gpt-4.1`, `gpt-4.1-mini`, `gpt-4.1-nano`, `claude-opus-4-5`, `claude-sonnet-4-5`, `claude-haiku-4-5`, `gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-2.5-flash-lite`, `deepseek-r1`, `deepseek-v3`, `llama-4-maverick-400b`, `qwen3-235b`):
  `{ id, name, provider, tier ("frontier_reasoning" | "flagship_general" | "fast_mini" | "open_weights_hosted"), inputPer1M, outputPer1M, cachedInputPer1M, cacheWritePer1M, batchDiscountPct, contextWindow }`
- `gpus` (11 GPUs: `rtx-3090`, `rtx-4090`, `rtx-5090`, `mac-studio-128gb`, `mac-studio-192gb`, `l40s-48gb`, `a100-80gb`, `h100-80gb`, `h200-141gb`, `b200-192gb`, `mi300x-192gb`):
  `{ id, name, category ("local" | "unified" | "cloud"), vramGB, memoryBandwidthGBs, tdpWatts, purchasePriceUSD, cloudOnDemandHourly, cloudSpotHourly, serverlessPerSecUSD, loraTokPerSec7B, qloraTokPerSec7B, loraTokPerSec70B, qloraTokPerSec70B }`
- `localModelPresets` (8 presets: `preset-7b`, `preset-8b`, `preset-14b`, `preset-32b`, `preset-70b`, `preset-120b`, `preset-235b-moe`, `preset-405b`):
  `{ id, name, totalParamsB, activeParamsB, numLayers, kvHeads, headDim }`
- `quantizations` (6 quants: `fp16`, `q8_0`, `q6_k`, `q4_k_m`, `q3_k_m`, `q2_k`):
  `{ id, name, bitsPerWeight, bytesPerParam }`
- `embeddings` (6 models: `text-embedding-3-small`, `text-embedding-3-large`, `gemini-embedding-001`, `voyage-3-large`, `voyage-3-lite`, `bge-m3-hosted`):
  `{ id, name, provider, costPer1M, dimensions }`
- `voice`:
  - `stt` (`deepgram-nova-3`, `openai-gpt-4o-mini-transcribe`, `openai-whisper-v3`, `assemblyai-universal-2`): `{ id, name, provider, perMinuteUSD }`
  - `tts` (`elevenlabs-flash-v2-5`, `elevenlabs-multilingual-v2`, `cartesia-sonic-2`, `openai-gpt-4o-mini-tts`, `deepgram-aura-2`): `{ id, name, provider, perMinuteUSD }`
  - `telephony` (`twilio-voice-us`, `telnyx-voice-sip`, `vonage-voice-api`, `webrtc-browser`): `{ id, name, provider, perMinuteUSD }`
- `mediaGen`:
  - `imageApis` (`gpt-image-1-medium`, `gpt-image-1-high`, `flux-1-1-pro`, `flux-1-schnell-hosted`, `imagen-3-fast`, `ideogram-v3`): `{ id, name, provider, costPerImageUSD, defaultResolution }`
  - `videoApis` (`veo-3-fast`, `sora-standard`, `kling-2-0-master`, `runway-gen4-turbo`, `luma-ray-2`): `{ id, name, provider, costPerSecondUSD, defaultClipSeconds, resolution }`
  - `openWeightGpuBenchmarks` (`flux-dev-h100`, `flux-dev-4090`, `sdxl-lightning-l40s`, `wan-2-1-14b-h100`, `hunyuan-video-h100`): `{ id, name, mediaType ("image" | "video"), gpuId, minVramGB, secondsPerUnit, unitLabel }`

#### `src/data/affiliates.json` & Strict Partner Policy
- `ftcDisclosure`: `string`
- `categories`:
  - `cloud_gpu` -> RunPod (`https://example.com/aff/runpod`)
  - `vps_hosting` -> DigitalOcean primary (`https://example.com/aff/digitalocean`) + `secondaryPartner` Hostinger (`https://example.com/aff/hostinger`)
  - `vector_db` -> DigitalOcean Managed OpenSearch / PostgreSQL pgvector (`https://example.com/aff/digitalocean`)
  - `hardware_amazon` -> Amazon (`https://example.com/aff/amazon`)
  - `template_gumroad` -> Gumroad (`https://example.com/aff/gumroad`)
- `dynamicTriggers`:
  - `vram_exceeded` -> switches `[data-affiliate-card]` to RunPod Cloud GPU CTA
  - `budget_vps` -> switches `[data-affiliate-card]` to Hostinger Budget VPS CTA
- **Partner Exclusivity**: NEVER reference unlisted VPS or vector database vendors (specifically never mention Hetzner or Qdrant anywhere in UI text, FAQs, methodology, or code).

### 5. Strict Layout, Responsive & QA Rules
1. **Desktop Above-the-Fold Budget (`1440x900`)**: Keep `slot="results"` compact (target height `<= 430px`: 1 hero metric banner, 2x2 compact KPI tiles, 1 stacked visual breakdown bar + compact legend, optional single-line status banner) so the `[data-affiliate-card]` immediately underneath sits cleanly above `y = 900` on `1440x900`.
2. **Mobile Zero Horizontal Overflow (`375x812`)**: Always place `min-w-0` on flex/grid children, wrap wide formulas/tables in `overflow-x-auto`, and stack multi-column input rows on mobile (`grid-cols-1 sm:grid-cols-2`).
3. **Zero Forbidden Literal Error Tokens in Visible Text**: NEVER print the literal strings `"NaN"`, `"Infinity"`, or `"undefined"` anywhere in rendered DOM text, labels, badges, formulas, or explanatory prose (if discussing mathematical edge cases in methodology or FAQs, write `"division by zero"`, `"unbounded"`, or `"invalid numeric input"` instead).


---

## Phase 5 Autonomous Guardrails

These rules apply unconditionally to all automated pricing refresh, calculator expansion, and deployment routines:

- **Immutable Production Files**: NEVER modify `src/data/affiliates.json`, `public/_headers`, or the `<meta name="google-site-verification" content="eTPgPAH7ocdldwsn4yb0aq48BgIEP3sTyNvf745YK-M" />` tag in `src/layouts/BaseLayout.astro` during automated expansion or pricing runs.
- **Route Preservation**: NEVER delete, rename, or break any existing calculator routes in `src/pages/tools/*.astro` or `src/data/calculators-registry.ts`.
- **Mandatory Verification Gate**: NEVER deploy to Cloudflare Pages if `npx tsc --noEmit`, `npm run build`, or `node scripts/verify-dist.mjs` (with `AFFILIATE_PLACEHOLDER_POLICY=fail`) exits non-zero.
- **Calculator Quality Contract**: Every new calculator pulled from `src/data/expansion-backlog.json` MUST follow all `.antigravity/rules.md` and Phase 2 contract rules:
  - Import all pricing/hardware/benchmark rates exclusively from `src/data/models-pricing.json` (zero hardcoded pricing or affiliate URLs).
  - Include a **Custom Rate Override** toggle (`<input type="checkbox">` revealing editable rate inputs).
  - Execute 100% client-side in typed `<script>` modules using `src/lib/math.ts` sanitizers (`sanitizeNum`, `clampNonNeg`, `clampRange`, `safeDiv`) with `tabular-nums` and zero `NaN`, `Infinity`, `-Infinity`, or `undefined` leaks in DOM text or prose.
  - Support bidirectional URL `?query` state serialization and `#share-scenario-btn` binding via `readQueryState`, `writeQueryState`, and `bindShareButton`.
  - Use `CalculatorLayout.astro` with 4 concise, high-intent FAQs mirrored in `FAQPage` + `SoftwareApplication` JSON-LD, 3 sibling `relatedSlugs` in `src/data/calculators-registry.ts`, Desktop (`1440x900`) above-the-fold results + Affiliate CTA card, and Mobile (`375x812`) zero horizontal overflow.
- **Backlog & Audit Logging**: After verified build and live Cloudflare Pages deployment of any backlog item, update its entry in `src/data/expansion-backlog.json` (`"status": "published"`, `"publishedAt": "YYYY-MM-DD"`) and append a row to `AUTOMATION_LOG.md`.
