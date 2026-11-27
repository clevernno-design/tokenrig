#!/usr/bin/env node
// Zero-dependency pre-launch verification & git publish script for TokenRig.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, verifyDist, findPlaceholderUrls, walk } from './verify-dist.mjs';

const EXPECTED_TOOLS = [
  'ai-saas-gross-margin',
  'automation-proposal-roi',
  'batch-api-vs-realtime',
  'bulk-image-video-gen-budget',
  'buy-gpu-vs-cloud-roi',
  'cloud-gpu-ondemand-vs-spot',
  'idle-gpu-waste-simulator',
  'local-llm-tokens-per-second',
  'local-llm-vram-calculator',
  'local-token-cost-estimator',
  'lora-qlora-finetuning-cost',
  'model-ssd-download-calculator',
  'multi-gpu-psu-electricity',
  'multi-model-routing-savings',
  'multi-turn-agent-cost',
  'prompt-caching-savings',
  'rag-embeddings-indexing-cost',
  'unlimited-ai-plan-limits',
  'vector-db-ram-sizing',
  'voice-ai-cost-per-minute',
];

const DEFAULT_MESSAGE = 'feat: initial TokenRig launch (20 AI FinOps & GPU calculators)';

const args = process.argv.slice(2);
const doPush = args.includes('--push');
const forcePush = args.includes('--force');
const strictAffiliates = args.includes('--strict-affiliates');
const msgArg = args.find((a) => a.startsWith('--message='));
const commitMessage = msgArg ? msgArg.slice('--message='.length) : DEFAULT_MESSAGE;

let blockingCount = 0;
let warningCount = 0;

function pass(text) { console.log(`  ✔ ${text}`); }
function warn(text) { warningCount++; console.log(`  ⚠ ${text}`); }
function fail(text) { blockingCount++; console.log(`  ✖ ${text}`); }
function info(text) { console.log(`    ${text}`); }

function runGit(gitArgs, inherit = false) {
  return spawnSync('git', gitArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : 'pipe',
  });
}

// 1. Calculator sources
console.log('\n[1/5] Calculator sources (src/pages/tools/)');
const toolsDir = path.join(ROOT, 'src', 'pages', 'tools');
const missingTools = [];
for (const slug of EXPECTED_TOOLS) {
  const target = path.join(toolsDir, `${slug}.astro`);
  if (!fs.existsSync(target)) missingTools.push(slug);
}
if (missingTools.length === 0) {
  pass(`All ${EXPECTED_TOOLS.length}/${EXPECTED_TOOLS.length} expected .astro calculators present`);
} else {
  for (const slug of missingTools) fail(`Missing calculator source: src/pages/tools/${slug}.astro`);
}
if (fs.existsSync(toolsDir)) {
  const allAstro = fs.readdirSync(toolsDir).filter((f) => f.endsWith('.astro'));
  const extras = allAstro.filter((f) => !EXPECTED_TOOLS.includes(f.replace(/\.astro$/, '')));
  for (const extra of extras) info(`+ Extra calculator: src/pages/tools/${extra}`);
  info(`Total .astro files in src/pages/tools/: ${allAstro.length}`);
}

// 2. Build artifacts
console.log('\n[2/5] Build artifacts (dist/)');
const distResult = verifyDist({ root: ROOT, minToolPages: EXPECTED_TOOLS.length });
for (const m of distResult.info) pass(m);
for (const m of distResult.warnings) warn(m);
for (const m of distResult.errors) fail(m);

const distIndexPath = path.join(ROOT, 'dist', 'index.html');
const srcDir = path.join(ROOT, 'src');
if (fs.existsSync(distIndexPath) && fs.existsSync(srcDir)) {
  const distMtime = fs.statSync(distIndexPath).mtimeMs;
  let newestSrcMtime = 0;
  for (const f of walk(srcDir)) {
    const mtime = fs.statSync(f).mtimeMs;
    if (mtime > newestSrcMtime) newestSrcMtime = mtime;
  }
  if (newestSrcMtime > distMtime) {
    warn('dist may be stale - rebuild before pushing (files in src/ are newer than dist/index.html)');
  } else {
    pass('dist/index.html is up to date with src/');
  }
}

// 3. Affiliate placeholders
console.log('\n[3/5] Affiliate placeholders (src/data/affiliates.json)');
const { error: affError, hits: affHits } = findPlaceholderUrls(ROOT, 'example.com');
if (affError) {
  fail(`src/data/affiliates.json: ${affError}`);
} else if (affHits.length === 0) {
  pass('Zero example.com placeholder URLs remaining');
} else {
  for (const hit of affHits) {
    const line = `${hit.path} → ${hit.value}`;
    if (strictAffiliates) fail(line);
    else warn(line);
  }
}

// 4. SEO alignment
console.log('\n[4/5] SEO alignment (astro.config.mjs & public/robots.txt)');
const astroConfigPath = path.join(ROOT, 'astro.config.mjs');
const robotsPath = path.join(ROOT, 'public', 'robots.txt');
if (!fs.existsSync(astroConfigPath) || !fs.existsSync(robotsPath)) {
  warn('astro.config.mjs or public/robots.txt missing; skipping SEO alignment check');
} else {
  const astroCfg = fs.readFileSync(astroConfigPath, 'utf8');
  const robotsTxt = fs.readFileSync(robotsPath, 'utf8');
  const siteMatch = astroCfg.match(/site:\s*['"]([^'"]+)['"]/);
  const sitemapMatch = robotsTxt.match(/^Sitemap:\s*(\S+)/im);
  if (!siteMatch || !sitemapMatch) {
    warn('Could not parse site in astro.config.mjs or Sitemap in public/robots.txt');
  } else {
    const expectedSitemap = `${siteMatch[1].replace(/\/$/, '')}/sitemap-index.xml`;
    if (sitemapMatch[1] === expectedSitemap) {
      pass(`Aligned: ${expectedSitemap}`);
    } else {
      warn(`Sitemap mismatch: robots.txt has "${sitemapMatch[1]}", expected "${expectedSitemap}"`);
    }
  }
}

// 5. Git
console.log('\n[5/5] Git repository status');
if (!fs.existsSync(path.join(ROOT, '.git'))) {
  fail('.git directory does not exist (run `git init -b main` first)');
} else {
  pass('.git directory present');
  const branchRes = runGit(['symbolic-ref', '--short', 'HEAD']);
  const branch = branchRes.status === 0 ? branchRes.stdout.trim() : '';
  if (!branch) {
    fail('Could not determine current git branch');
  } else if (doPush && branch !== 'main') {
    fail(`Current branch is "${branch}"; --push requires "main"`);
  } else {
    pass(`Current branch: ${branch}`);
  }

  const remoteRes = runGit(['remote', 'get-url', 'origin']);
  if (remoteRes.status === 0 && remoteRes.stdout.trim()) {
    pass(`origin remote: ${remoteRes.stdout.trim()}`);
  } else if (doPush) {
    fail('Git remote "origin" is not configured');
  } else {
    warn('Git remote "origin" is not configured yet');
  }

  console.log('\n  --- git status --short ---');
  runGit(['status', '--short'], true);
  console.log('  --------------------------');
}

console.log(`\nSummary: ${blockingCount} blocking error(s), ${warningCount} warning(s).`);

if (!doPush) {
  console.log('Dry run only. Re-run with --push to commit & push.');
  process.exit(blockingCount > 0 ? 1 : 0);
}

if (blockingCount > 0 && !forcePush) {
  console.error('Aborting --push due to blocking errors. Fix them or pass --force to override.');
  process.exit(1);
}

console.log('\nStaging changes (git add .)...');
const addRes = runGit(['add', '.']);
if (addRes.status !== 0) {
  console.error(addRes.stderr || 'git add failed');
  process.exit(addRes.status ?? 1);
}

const stagedRes = runGit(['diff', '--cached', '--name-only']);
if (stagedRes.status !== 0) {
  console.error(stagedRes.stderr || 'git diff --cached --name-only failed');
  process.exit(stagedRes.status ?? 1);
}
const stagedFiles = stagedRes.stdout.split(/\r?\n/).filter(Boolean);
const unsafeFiles = stagedFiles.filter((filePath) => {
  const norm = filePath.replace(/\\/g, '/');
  const base = path.posix.basename(norm);
  if (norm.startsWith('node_modules/') || norm.startsWith('dist/')) return true;
  if (base.startsWith('.env') && base !== '.env.example') return true;
  return false;
});
if (unsafeFiles.length > 0) {
  console.error('ERROR: Unsafe files were staged:', unsafeFiles.join(', '));
  runGit(['reset'], true);
  process.exit(1);
}

const quietRes = runGit(['diff', '--cached', '--quiet']);
if (quietRes.status === 1) {
  console.log(`Committing with message: "${commitMessage}"`);
  const commitRes = runGit(['commit', '-m', commitMessage], true);
  if (commitRes.status !== 0) process.exit(commitRes.status ?? 1);
} else if (quietRes.status === 0) {
  console.log('nothing new to commit');
} else {
  console.error(quietRes.stderr || 'git diff --cached --quiet failed');
  process.exit(quietRes.status ?? 1);
}

console.log('Pushing to origin main...');
const pushRes = runGit(['push', '-u', 'origin', 'main'], true);
process.exit(pushRes.status ?? 1);
