# TokenRig — Phases 4 & 5 Handoff Blueprint

```yaml
repo:
  owner: clevernno-design
  name: tokenrig
  url: https://github.com/clevernno-design/tokenrig
  git_remote: https://github.com/clevernno-design/tokenrig.git
  visibility: public
  default_branch: main

cloudflare_pages:
  project_name: tokenrig
  production_branch: main
  framework_preset: Astro
  build_command: npm run build
  build_output_directory: dist
  root_directory: /
  env:
    NODE_VERSION: "22"
  expected_url: https://tokenrig.pages.dev

ci:
  workflow: .github/workflows/ci-verify.yml
  job: verify
  affiliate_policy_env: AFFILIATE_PLACEHOLDER_POLICY

scripts:
  verify: node scripts/verify-dist.mjs
  publish: node scripts/publish-when-ready.mjs --push

status: Phase 3 QA pending; working tree uncommitted (no commits yet)
```

---

## 1. Git Remote Verification

```text
origin	https://github.com/clevernno-design/tokenrig.git (fetch)
origin	https://github.com/clevernno-design/tokenrig.git (push)
```

---

## 2. Cloudflare Pages Setup ($0 Free Plan)

1. Open **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Authorize/select repository **`clevernno-design/tokenrig`**.
3. Apply these exact build parameters:
   - **Project name:** `tokenrig`
   - **Production branch:** `main`
   - **Framework preset:** `Astro`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** `/`
   - **Environment variables:** `NODE_VERSION` = `22`
4. Deploy cost is **$0/month** on Cloudflare Pages Free tier (unlimited static requests & bandwidth).
5. Note: If `tokenrig.pages.dev` is already taken globally, Cloudflare will assign a suffixed subdomain (e.g., `tokenrig-xxx.pages.dev`). If so, update `site` and `robots.txt` in Phase 4 step 3.

---

## 3. Phase 4 Launch Checklist (For Gemini)

- [ ] **1. Confirm Phase 3 QA:** Verify all 20 calculators passed `/browser` Desktop (`1440x900`) & Mobile (`375x812`) QA and `npm run build` completes with 0 errors.
- [ ] **2. Swap Affiliate Placeholders:** Replace all 8 `example.com` placeholder URLs in `src/data/affiliates.json`:
  - `categories.cloud_gpu.url` (`https://example.com/aff/runpod`)
  - `categories.vps_hosting.url` (`https://example.com/aff/digitalocean`)
  - `categories.vps_hosting.secondaryPartner.url` (`https://example.com/aff/hostinger`)
  - `categories.vector_db.url` (`https://example.com/aff/digitalocean`)
  - `categories.hardware_amazon.url` (`https://example.com/aff/amazon`)
  - `categories.template_gumroad.url` (`https://example.com/aff/gumroad`)
  - `dynamicTriggers.vram_exceeded.url` (`https://example.com/aff/runpod`)
  - `dynamicTriggers.budget_vps.url` (`https://example.com/aff/hostinger`)
  Then flip `AFFILIATE_PLACEHOLDER_POLICY: fail` in `.github/workflows/ci-verify.yml`.
- [ ] **3. Align Canonical URL & Sitemap:** Ensure `site` in `astro.config.mjs` and the `Sitemap:` directive in `public/robots.txt` match the live `.pages.dev` (or custom) domain, then run `npm run build`.
- [ ] **4. Pre-Launch Check & Push:** Run `node scripts/publish-when-ready.mjs` (dry run) to confirm 0 blocking errors, then run `node scripts/publish-when-ready.mjs --push` (add `--strict-affiliates` once URLs are swapped).
- [ ] **5. Connect Cloudflare Pages:** Create the Pages project using the parameters in Section 2 and trigger the first production deploy from `main`.
- [ ] **6. Verify Live Endpoints:** Confirm `https://<live-domain>/sitemap-index.xml`, `https://<live-domain>/robots.txt`, and HTTP security/cache headers from `public/_headers` are served cleanly.
- [ ] **7. Google Search Console:** Add the live property in Google Search Console and submit `https://<live-domain>/sitemap-index.xml`.
- [ ] **8. Verify GitHub Actions:** Confirm CI is green via `gh run list --workflow ci-verify.yml`.

---

## 4. Phase 5 Autonomous Post-Launch Contract (For Gemini)

### A. Weekly Pricing & Hardware Refresh
- Update `src/data/models-pricing.json` weekly.
- Keep the existing JSON schema and top-level/item key names unchanged so calculator scripts never break.
- Update `lastUpdated` (`YYYY-MM-DD`) and cite official provider pricing pages in the commit body.
- **Never** hardcode prices or hardware specs inside `.astro` calculator files.

### B. Daily New Calculator Generation
- Create one new calculator at `src/pages/tools/<slug>.astro` using `CalculatorLayout.astro` and register it in `src/data/calculators-registry.ts`.
- Strictly follow `AGENTS.md`:
  - Use `src/lib/math.ts` sanitizers (`sanitizeNum`, `clampNonNeg`, `clampRange`, safe division) — zero `NaN`/`Infinity` leaks.
  - Include a "Custom Rate" override toggle and "Share Scenario" URL serialization.
  - Render 4 FAQs in HTML mirrored in `FAQPage` + `SoftwareApplication` JSON-LD, 3 sibling related calculator links, and affiliate CTAs from `src/data/affiliates.json`.
- **Never** remove or rename existing calculator slugs.
- `MIN_TOOL_PAGES` in `.github/workflows/ci-verify.yml` may only be raised, never lowered.

### C. Mandatory QA Gate Before Shipping
1. `npm run build` passes with 0 errors.
2. `node scripts/verify-dist.mjs` exits `0`.
3. `/browser` inspection against `npm run preview` on Desktop (`1440x900`) and Mobile (`375x812`) shows 0 console errors and 0 horizontal overflow.

### D. Shipping Workflow
- **Recommended (PR-gated):**
  1. Create branch `auto/<YYYY-MM-DD>-<slug>` and push it.
  2. Open PR with `gh pr create --fill` and wait for CI via `gh pr checks --watch`.
  3. Merge only when CI is green: `gh pr merge --squash --delete-branch`.
  *(Cloudflare Pages automatically builds branch previews and deploys production solely from `main`.)*
- **Direct Push (simple path):**
  `node scripts/publish-when-ready.mjs --push --message="feat(tools): add <slug> calculator"`

### E. Failure Policy & Hardening
- If CI goes red on `main`, fix forward or `git revert` the same day. **Never** force-push and **never** skip CI.
- **Optional post-launch hardening:** Enable GitHub branch protection on `main` requiring the `verify` status check (free on public repositories).
- **Commit conventions:**
  - New tools: `feat(tools): add <slug> calculator`
  - Pricing updates: `chore(pricing): weekly refresh YYYY-MM-DD`
