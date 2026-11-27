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
