#!/usr/bin/env node
// TokenRig static-build verifier (zero dependencies). Used by CI and scripts/publish-when-ready.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REQUIRED_DIST_FILES = ['index.html', 'sitemap-index.xml', 'robots.txt', '_headers'];
const LEAK_RE = /(?<![A-Za-z0-9_$.])-?(?:NaN|Infinity)(?![A-Za-z0-9_$])/g;

export function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

export function getRegistrySlugs(root = ROOT) {
  const regPath = path.join(root, 'src', 'data', 'calculators-registry.ts');
  if (!fs.existsSync(regPath)) return [];
  const raw = fs.readFileSync(regPath, 'utf8');
  const startIdx = raw.indexOf('export const CALCULATORS');
  const slice = startIdx >= 0 ? raw.slice(startIdx) : raw;
  const endIdx = slice.indexOf('export function ');
  const body = (endIdx >= 0 ? slice.slice(0, endIdx) : slice)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  const slugs = [];
  for (const m of body.matchAll(/\bslug\s*:\s*['"]([a-z0-9-]+)['"]/g)) {
    slugs.push(m[1]);
  }
  return slugs;
}

export function findPlaceholderUrls(root = ROOT, needle = 'example.com') {
  const file = path.join(root, 'src', 'data', 'affiliates.json');
  if (!fs.existsSync(file)) return { file, error: 'file missing', hits: [] };
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { return { file, error: `invalid JSON: ${e.message}`, hits: [] }; }
  const hits = [];
  const visit = (node, p) => {
    if (typeof node === 'string') { if (node.includes(needle)) hits.push({ path: p, value: node }); }
    else if (Array.isArray(node)) node.forEach((v, i) => visit(v, `${p}[${i}]`));
    else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) visit(v, p ? `${p}.${k}` : k);
  };
  visit(data, '');
  return { file, error: null, hits };
}

export function verifyDist({ root = ROOT, minToolPages } = {}) {
  const dist = path.join(root, 'dist');
  const errors = [], warnings = [], info = [];
  if (!fs.existsSync(dist)) { errors.push('dist/ not found - run `npm run build` first.'); return { errors, warnings, info }; }
  for (const f of REQUIRED_DIST_FILES) {
    if (fs.existsSync(path.join(dist, f))) info.push(`OK dist/${f}`);
    else errors.push(`Missing required build artifact: dist/${f}`);
  }
  const registrySlugs = getRegistrySlugs(root);
  const overrideMin =
    typeof minToolPages === 'number' && Number.isFinite(minToolPages) && minToolPages > 0
      ? Math.floor(minToolPages)
      : 0;
  const effectiveMin = Math.max(20, registrySlugs.length, overrideMin);

  const toolDir = path.join(dist, 'tools');
  const toolPages = fs.existsSync(toolDir)
    ? fs.readdirSync(toolDir, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(toolDir, e.name, 'index.html'))).length
    : 0;
  if (toolPages < effectiveMin) {
    errors.push(`Only ${toolPages} calculator pages in dist/tools (expected >= ${effectiveMin}, registry has ${registrySlugs.length}).`);
  } else {
    info.push(`OK ${toolPages} calculator pages in dist/tools (min required: ${effectiveMin}, registry: ${registrySlugs.length})`);
  }
  for (const slug of registrySlugs) {
    const builtPath = path.join(toolDir, slug, 'index.html');
    if (!fs.existsSync(builtPath)) {
      errors.push(`Registered calculator missing in dist: dist/tools/${slug}/index.html`);
    }
  }

  const htmlFiles = walk(dist).filter((f) => f.endsWith('.html'));
  for (const f of htmlFiles) {
    const visible = fs.readFileSync(f, 'utf8')
      .replace(/<script\b(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/gi, ' ') // keep JSON-LD, drop JS
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ');
    for (const m of visible.matchAll(LEAK_RE)) {
      const ctx = visible.slice(Math.max(0, m.index - 50), m.index + 50).replace(/\s+/g, ' ').trim();
      errors.push(`Non-finite literal "${m[0]}" leaked into ${path.relative(root, f)} :: ${ctx}`);
    }
  }
  info.push(`Scanned ${htmlFiles.length} HTML files for NaN/Infinity leaks`);
  return { errors, warnings, info };
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const policy = (process.env.AFFILIATE_PLACEHOLDER_POLICY || 'warn').toLowerCase(); // warn | fail | off
  const rawMin = process.env.MIN_TOOL_PAGES;
  const parsedMin = rawMin !== undefined && rawMin.trim() !== '' ? Number.parseInt(rawMin, 10) : NaN;
  const minToolPages = Number.isFinite(parsedMin) && parsedMin > 0 ? parsedMin : undefined;
  const gha = process.env.GITHUB_ACTIONS === 'true';
  const { errors, warnings, info } = verifyDist({ minToolPages });
  if (policy !== 'off') {
    const { error, hits } = findPlaceholderUrls();
    if (error) errors.push(`src/data/affiliates.json: ${error}`);
    for (const h of hits) (policy === 'fail' ? errors : warnings).push(`Placeholder affiliate URL at ${h.path}: ${h.value}`);
  }
  info.forEach((m) => console.log(`  ${m}`));
  warnings.forEach((m) => console.log(gha ? `::warning file=src/data/affiliates.json::${m}` : `WARN  ${m}`));
  errors.forEach((m) => console.log(gha ? `::error::${m}` : `ERROR ${m}`));
  console.log(`\nverify-dist: ${errors.length} error(s), ${warnings.length} warning(s) [affiliate policy: ${policy}]`);
  process.exit(errors.length ? 1 : 0);
}
