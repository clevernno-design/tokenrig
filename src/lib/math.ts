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

/**
 * Safely converts an arbitrary input into a finite number.
 * Never returns a non-finite value.
 */
export function sanitizeNum(value: unknown, fallback = 0): number {
  const safeFallback = typeof fallback === 'number' && Number.isFinite(fallback) ? fallback : 0;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return safeFallback;
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return safeFallback;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return safeFallback;
    return Object.is(parsed, -0) ? 0 : parsed;
  }
  return safeFallback;
}

/**
 * Clamps any input to a finite number >= 0.
 */
export function clampNonNeg(value: unknown, fallback = 0): number {
  const n = sanitizeNum(value, fallback);
  return n < 0 ? 0 : n;
}

/**
 * Clamps any input into [min, max] safely.
 */
export function clampRange(value: unknown, min: number, max: number, fallback = min): number {
  const safeMin = sanitizeNum(min, 0);
  const safeMax = sanitizeNum(max, safeMin);
  const lo = Math.min(safeMin, safeMax);
  const hi = Math.max(safeMin, safeMax);
  const n = sanitizeNum(value, fallback);
  if (n < lo) return lo;
  if (n > hi) return hi;
  return Object.is(n, -0) ? 0 : n;
}

/**
 * Safe division that prevents division-by-zero and non-finite results.
 */
export function safeDiv(numerator: unknown, denominator: unknown, fallback = 0): number {
  const safeFallback = sanitizeNum(fallback, 0);
  const num = sanitizeNum(numerator, 0);
  const den = sanitizeNum(denominator, 0);
  if (den === 0) return safeFallback;
  const result = num / den;
  if (!Number.isFinite(result)) return safeFallback;
  return Object.is(result, -0) ? 0 : result;
}

/**
 * Formats USD currency values cleanly:
 * - "$0.00" when 0
 * - 4 decimals ("$0.0042") when 0 < |v| < 0.10
 * - 2 decimals with comma grouping ("$1,240.50") when |v| >= 0.10
 * - Preserves "-" prefix for negative values ("-$14.20", "-$0.0042")
 */
export function formatCurrency(value: unknown): string {
  const n = sanitizeNum(value, 0);
  const abs = Math.abs(n);
  if (abs === 0 || abs < 1e-9) {
    return '$0.00';
  }
  const sign = n < 0 ? '-' : '';
  if (abs < 0.1) {
    const micro = abs.toFixed(4);
    if (micro === '0.0000') {
      return '$0.0001';
    }
    return `${sign}$${micro}`;
  }
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${sign}$${formatted}`;
}

/**
 * Formats a standard number with comma grouping and fixed decimal places.
 */
export function formatNumber(value: unknown, decimals = 0): string {
  const n = sanitizeNum(value, 0);
  const d = clampRange(Math.round(sanitizeNum(decimals, 0)), 0, 6, 0);
  const normalized = Math.abs(n) < Math.pow(10, -(d + 2)) ? 0 : n;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  }).format(normalized);
}

/**
 * Formats large counts compactly (e.g. "12.5K", "1.4M", "2.1B").
 */
export function formatCompact(value: unknown, decimals = 1): string {
  const n = sanitizeNum(value, 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  const d = clampRange(Math.round(sanitizeNum(decimals, 1)), 0, 3, 1);

  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(d).replace(/\.0+$/, '')}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(d).replace(/\.0+$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${(abs / 1_000).toFixed(d).replace(/\.0+$/, '')}K`;
  }
  if (Number.isInteger(abs)) {
    return `${sign}${abs.toString()}`;
  }
  return `${sign}${abs.toFixed(d).replace(/\.0+$/, '')}`;
}

/**
 * Formats percentage points (e.g. 42.5 -> "42.5%").
 * Pass percentage value (0-100 scale), NOT raw 0-1 ratio.
 */
export function formatPercent(value: unknown, decimals = 1): string {
  const n = sanitizeNum(value, 0);
  const d = clampRange(Math.round(sanitizeNum(decimals, 1)), 0, 4, 1);
  const normalized = Math.abs(n) < Math.pow(10, -(d + 2)) ? 0 : n;
  return `${normalized.toFixed(d)}%`;
}

/**
 * Formats a duration in seconds into compact technical units (ms, s, m/s, h/m, d/h).
 */
export function formatDuration(seconds: unknown): string {
  const s = clampNonNeg(seconds, 0);
  if (s === 0) return '0s';
  if (s < 1) {
    const ms = Math.max(1, Math.round(s * 1000));
    return `${ms}ms`;
  }
  if (s < 60) {
    return s < 10 ? `${s.toFixed(1)}s` : `${Math.round(s)}s`;
  }
  if (s < 3600) {
    const mins = Math.floor(s / 60);
    const remSec = Math.round(s % 60);
    if (remSec === 60) return `${mins + 1}m 0s`;
    return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`;
  }
  if (s < 86400) {
    const hours = Math.floor(s / 3600);
    const mins = Math.round((s % 3600) / 60);
    if (mins === 60) return `${hours + 1}h 0m`;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  const days = Math.floor(s / 86400);
  const hours = Math.round((s % 86400) / 3600);
  if (hours === 24) return `${days + 1}d 0h`;
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
}

/**
 * Reads URL query parameters and coerces each key to match the type in `defaults`.
 */
export function readQueryState<T extends QueryStateMap>(defaults: T): T {
  const result: Record<string, string | number | boolean> = { ...defaults };
  if (typeof window === 'undefined') {
    return result as T;
  }
  const params = new URLSearchParams(window.location.search);
  for (const key of Object.keys(defaults)) {
    const raw = params.get(key);
    if (raw === null) continue;
    const defaultVal = defaults[key];
    if (typeof defaultVal === 'number') {
      result[key] = sanitizeNum(raw, defaultVal);
    } else if (typeof defaultVal === 'boolean') {
      const normalized = raw.trim().toLowerCase();
      result[key] = normalized === '1' || normalized === 'true' || normalized === 'yes';
    } else {
      result[key] = raw;
    }
  }
  return result as T;
}

/**
 * Serializes calculator state into URL query parameters via history.replaceState
 * and returns the full shareable URL.
 */
export function writeQueryState(state: QueryStateMap): string {
  if (typeof window === 'undefined') {
    return '';
  }
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(state)) {
    if (typeof val === 'boolean') {
      params.set(key, val ? '1' : '0');
    } else if (typeof val === 'number') {
      params.set(key, String(sanitizeNum(val, 0)));
    } else if (typeof val === 'string' && val.length > 0) {
      params.set(key, val);
    }
  }
  const query = params.toString();
  const nextRelative = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  window.history.replaceState(null, '', nextRelative);
  return window.location.href;
}

/**
 * Binds the Share Scenario button to serialize current state into the URL
 * and copy the link to clipboard with transient visual feedback.
 */
export function bindShareButton(
  getState: () => QueryStateMap,
  buttonSelector = '#share-scenario-btn'
): void {
  if (typeof document === 'undefined') return;
  const btn = document.querySelector<HTMLButtonElement>(buttonSelector);
  if (!btn || btn.dataset.shareBound === '1') return;
  btn.dataset.shareBound = '1';

  const labelEl = btn.querySelector<HTMLElement>('[data-share-label]');
  const originalText = (labelEl ? labelEl.textContent : btn.textContent)?.trim() || 'Share Scenario';
  let resetTimer: ReturnType<typeof setTimeout> | null = null;

  btn.addEventListener('click', async () => {
    const fullUrl = writeQueryState(getState());
    let copied = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(fullUrl);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      try {
        const temp = document.createElement('textarea');
        temp.value = fullUrl;
        temp.setAttribute('readonly', 'true');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        copied = true;
      } catch {
        copied = false;
      }
    }

    const feedback = copied ? 'Copied Link!' : 'URL Updated!';
    if (labelEl) {
      labelEl.textContent = feedback;
    } else {
      btn.textContent = feedback;
    }
    btn.setAttribute('data-copied', 'true');

    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      if (labelEl) {
        labelEl.textContent = originalText;
      } else {
        btn.textContent = originalText;
      }
      btn.removeAttribute('data-copied');
    }, 2000);
  });
}

/**
 * Dynamically switches or resets the contextual Affiliate Recommendation Card
 * using JSON embedded statically in #affiliate-triggers-data.
 * Pass e.g. 'vram_exceeded' or 'budget_vps', or null to restore the page's default partner.
 */
export function setAffiliateTrigger(triggerKey: string | null): void {
  if (typeof document === 'undefined') return;
  const dataEl = document.getElementById('affiliate-triggers-data');
  if (!dataEl || !dataEl.textContent) return;

  let parsed: EmbeddedAffiliateData;
  try {
    parsed = JSON.parse(dataEl.textContent) as EmbeddedAffiliateData;
  } catch {
    return;
  }

  const active =
    triggerKey && parsed.triggers && parsed.triggers[triggerKey]
      ? parsed.triggers[triggerKey]
      : parsed.defaultCard;
  if (!active) return;

  const cards = document.querySelectorAll<HTMLElement>('[data-affiliate-card]');
  cards.forEach((card) => {
    card.setAttribute('data-active-trigger', triggerKey ?? 'default');

    const badgeEl = card.querySelector<HTMLElement>('[data-affiliate-badge]');
    if (badgeEl) badgeEl.textContent = active.badge;

    const headlineEl = card.querySelector<HTMLElement>('[data-affiliate-headline]');
    if (headlineEl) headlineEl.textContent = active.headline;

    const descEl = card.querySelector<HTMLElement>('[data-affiliate-description]');
    if (descEl) descEl.textContent = active.description;

    const linkEl = card.querySelector<HTMLAnchorElement>('[data-affiliate-link]');
    if (linkEl) {
      linkEl.href = active.url;
      const ctaTextEl = linkEl.querySelector<HTMLElement>('[data-affiliate-cta-text]');
      if (ctaTextEl) {
        ctaTextEl.textContent = active.ctaLabel;
      } else {
        linkEl.textContent = active.ctaLabel;
      }
    }

    const secondaryEl = card.querySelector<HTMLAnchorElement>('[data-affiliate-secondary-link]');
    if (secondaryEl) {
      if (active.secondaryPartner) {
        secondaryEl.href = active.secondaryPartner.url;
        const secTextEl = secondaryEl.querySelector<HTMLElement>('[data-affiliate-secondary-text]');
        if (secTextEl) {
          secTextEl.textContent = active.secondaryPartner.ctaLabel;
        } else {
          secondaryEl.textContent = active.secondaryPartner.ctaLabel;
        }
        secondaryEl.hidden = false;
        secondaryEl.classList.remove('hidden');
      } else {
        secondaryEl.hidden = true;
        secondaryEl.classList.add('hidden');
      }
    }
  });
}


/**
 * Selects a default LLM dynamically by tier with graceful fallback to models[0].
 */
export function pickDefaultLlm<T extends { id: string; tier?: string; inputPer1M?: number }>(
  models: T[],
  preferredTier: 'flagship_general' | 'frontier_reasoning' | 'fast_mini' | 'open_weights_hosted' = 'flagship_general',
  cheapestInTier = false
): T {
  const matches = models.filter((m) => m.tier === preferredTier);
  if (matches.length > 0) {
    if (cheapestInTier) {
      return [...matches].sort((a, b) => (a.inputPer1M ?? 0) - (b.inputPer1M ?? 0))[0];
    }
    return matches[0];
  }
  return models[0];
}
