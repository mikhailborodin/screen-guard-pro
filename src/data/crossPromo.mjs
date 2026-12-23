import { escapeHtml } from './conversion.mjs';
import { getCopy, getLocaleMeta } from './locales.mjs';
import { trackWebEvent } from './webTelemetry.mjs';

export const CROSS_PROMO_SOURCE_PRODUCT = 'screen_privacy_blur';
export const CROSS_PROMO_DEFAULT_VARIANT = 'default';
export const CROSS_PROMO_IMPRESSION_THRESHOLD = 0.5;
export const CROSS_PROMO_IMPRESSION_DELAY_MS = 1000;

export const PROMO_PRODUCTS = [
  {
    id: 'calendlab',
    name: 'CalendLab',
    url: 'https://calendlab.com/',
    logo: '/images/products/calendlab.svg',
    translationKey: 'crossPromo.calendlab',
    enabled: true,
    order: 1,
    accent: 'blue',
  },
  {
    id: 'dicto',
    name: 'Dicto.me',
    url: 'https://dicto.me/',
    logo: '/images/products/dicto.svg',
    translationKey: 'crossPromo.dicto',
    enabled: true,
    order: 2,
    accent: 'orange',
  },
];

export function getEnabledPromoProducts(products = PROMO_PRODUCTS) {
  if (!Array.isArray(products)) return [];
  return products
    .filter((product) => Boolean(product && product.enabled))
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function buildCrossPromoUrl(baseUrl, placement, productId) {
  const parsed = new URL(baseUrl);
  parsed.hash = '';
  const params = new URLSearchParams({
    utm_source: 'privacyblur',
    utm_medium: 'cross_promo',
    utm_campaign: placement,
    utm_content: `${productId}_card`,
  });
  parsed.search = params.toString();
  return parsed.toString();
}

function readNestedPath(rootObj, dotPath) {
  if (!rootObj || typeof dotPath !== 'string') return undefined;
  return dotPath.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), rootObj);
}

export function getPromoSectionCopy(locale = 'en', placement = 'welcome_page') {
  const normalizedLocale = getLocaleMeta(locale).code;
  const localized = getCopy(normalizedLocale)?.crossPromo?.[placement];
  const fallback = getCopy('en')?.crossPromo?.[placement];
  return {
    heading: localized?.heading || fallback?.heading || '',
    subtitle: localized?.subtitle || fallback?.subtitle || '',
  };
}

export function getPromoProductCopy(locale = 'en', translationKey = '') {
  const normalizedLocale = getLocaleMeta(locale).code;
  const localized = readNestedPath(getCopy(normalizedLocale), translationKey);
  const fallback = readNestedPath(getCopy('en'), translationKey);
  return {
    headline: localized?.headline || fallback?.headline || '',
    description: localized?.description || fallback?.description || '',
    cta: localized?.cta || fallback?.cta || '',
  };
}

export function hasCrossPromoAnalyticsConsent(win, doc) {
  const targetWin = win || (typeof window !== 'undefined' ? window : undefined);
  const targetDoc = doc || targetWin?.document || (typeof document !== 'undefined' ? document : undefined);
  if (!targetWin) return false;

  if (targetWin.__pbAnalyticsConsent === false) return false;

  try {
    if (
      targetWin.posthog &&
      typeof targetWin.posthog.has_opted_out_capturing === 'function' &&
      targetWin.posthog.has_opted_out_capturing()
    ) {
      return false;
    }
  } catch {
    // Ignore errors from third-party consent wrappers.
  }

  const deniedValues = new Set(['false', '0', 'denied', 'rejected', 'opt_out', 'opted_out', 'no']);
  const consentKeys = ['pb_analytics_consent', 'analytics_consent', 'cookie_consent'];

  const isDeniedRaw = (raw) => {
    if (typeof raw !== 'string') return false;
    const trimmed = raw.trim();
    if (!trimmed) return false;
    const lower = trimmed.toLowerCase();
    if (deniedValues.has(lower)) return true;
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && (parsed.analytics === false || deniedValues.has(String(parsed.analytics || '').toLowerCase()))) {
          return true;
        }
      } catch {
        return false;
      }
    }
    return false;
  };

  for (const key of consentKeys) {
    try {
      const stored = targetWin.localStorage?.getItem(key);
      if (isDeniedRaw(stored)) return false;
    } catch {
      // Ignore storage access errors in restricted modes.
    }
    try {
      const prefix = `${key}=`;
      const hit = (targetDoc?.cookie || '')
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(prefix));
      if (hit && isDeniedRaw(decodeURIComponent(hit.slice(prefix.length)))) {
        return false;
      }
    } catch {
      // Ignore cookie parse errors.
    }
  }

  return true;
}

export function createCrossPromoEventProperties({
  targetProduct,
  placement,
  position,
  locale = 'en',
  variant = CROSS_PROMO_DEFAULT_VARIANT,
}) {
  return {
    source_product: CROSS_PROMO_SOURCE_PRODUCT,
    target_product: targetProduct,
    placement,
    position,
    variant,
    locale: getLocaleMeta(locale).code,
  };
}

export function emitCrossPromoEvent(eventName, properties, options = {}) {
  const win = options.win || (typeof window !== 'undefined' ? window : undefined);
  const doc = options.doc || win?.document || (typeof document !== 'undefined' ? document : undefined);
  if (!win) return false;
  if (!hasCrossPromoAnalyticsConsent(win, doc)) return false;

  if (typeof options.onTrack === 'function') {
    options.onTrack(eventName, properties);
  }

  try {
    if (win.posthog && typeof win.posthog.capture === 'function') {
      win.posthog.capture(eventName, properties);
    }
  } catch {
    // Never block user interaction on analytics failure.
  }

  if (win.__pbTelemetry && typeof win.__pbTelemetry.track === 'function') {
    win.__pbTelemetry.track(eventName, properties);
  } else if (typeof window !== 'undefined' && win === window) {
    trackWebEvent(eventName, properties);
  }

  return true;
}

const externalArrowSvg = `<svg class="m-cross-promo-arrow" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5"/><path d="M5.75 4.5h5.75v5.75"/></svg>`;

export function crossPromoHtml(placement = 'welcome_page', locale = 'en', products = PROMO_PRODUCTS) {
  const enabledProducts = getEnabledPromoProducts(products);
  if (enabledProducts.length === 0) return '';

  const normalizedLocale = getLocaleMeta(locale).code;
  const sectionCopy = getPromoSectionCopy(normalizedLocale, placement);
  const headingId = `cross-promo-heading-${placement}`;
  const isUninstall = placement === 'uninstall_page';
  const isSingle = enabledProducts.length === 1;

  const cardsHtml = enabledProducts
    .map((product, index) => {
      const position = index + 1;
      const copy = getPromoProductCopy(normalizedLocale, product.translationKey);
      const destinationUrl = buildCrossPromoUrl(product.url, placement, product.id);
      const accent = product.accent || 'teal';
      return `<a class="m-cross-promo-card" href="${escapeHtml(destinationUrl)}" target="_blank" rel="noopener noreferrer" data-cross-promo-card data-promo-product="${escapeHtml(product.id)}" data-promo-placement="${escapeHtml(placement)}" data-promo-position="${position}" data-promo-locale="${escapeHtml(normalizedLocale)}" data-accent="${escapeHtml(accent)}"><div class="m-cross-promo-top"><img class="m-cross-promo-logo" src="${escapeHtml(product.logo)}" alt="" aria-hidden="true" width="44" height="44" decoding="async" /><span class="m-cross-promo-name">${escapeHtml(product.name)}</span></div><h3 class="m-cross-promo-headline">${escapeHtml(copy.headline)}</h3><p class="m-cross-promo-desc">${escapeHtml(copy.description)}</p><span class="m-cross-promo-cta" data-cross-promo-cta><span>${escapeHtml(copy.cta)}</span>${externalArrowSvg}</span></a>`;
    })
    .join('');

  return `<section class="m-wrap m-cross-promo${isUninstall ? ' m-cross-promo--uninstall' : ''}" aria-labelledby="${escapeHtml(headingId)}" data-cross-promo-section="${escapeHtml(placement)}"><div class="m-cross-promo-header"><h2 id="${escapeHtml(headingId)}" class="m-cross-promo-heading">${escapeHtml(sectionCopy.heading)}</h2><p class="m-cross-promo-subtitle">${escapeHtml(sectionCopy.subtitle)}</p></div><div class="m-cross-promo-grid${isSingle ? ' m-cross-promo-grid--single' : ''}">${cardsHtml}</div></section>`;
}

// Set the destination synchronously before the browser follows the link.
// Restore the clean link for copy-link, retries and consent changes.
export function preparePromoClick(card, win, consent) {
  const url = new URL(card.href);
  url.searchParams.delete('click_id');
  const clean = url.href;
  const id = consent ? win.crypto?.randomUUID?.() : undefined;
  if (id) url.searchParams.set('click_id', id);
  const destination = url.href;
  card.href = destination;
  if (id) win.setTimeout(() => {
    if (card.href === destination) card.href = clean;
  }, 0);
  return id;
}

// Self-contained initializer so static pre-rendered Welcome/Uninstall HTML can embed it via .toString() without loading React.
export function initializeCrossPromo(root = document, prepare = preparePromoClick) {
  const doc = root?.ownerDocument || root;
  const win = doc?.defaultView || (typeof window !== 'undefined' ? window : undefined);
  if (!win || !doc || typeof root?.querySelectorAll !== 'function') return () => {};

  const cards = [...root.querySelectorAll('a[data-cross-promo-card]')].filter(
    (card) => card.dataset?.crossPromoManaged !== 'react',
  );
  if (cards.length === 0) return () => {};

  const deniedValues = new Set(['false', '0', 'denied', 'rejected', 'opt_out', 'opted_out', 'no']);
  const hasConsent = () => {
    if (win.__pbAnalyticsConsent === false) return false;
    try {
      if (win.posthog && typeof win.posthog.has_opted_out_capturing === 'function' && win.posthog.has_opted_out_capturing()) {
        return false;
      }
    } catch {
      // Ignore consent wrapper errors.
    }
    const isDenied = (raw) => {
      if (typeof raw !== 'string') return false;
      const trimmed = raw.trim();
      if (!trimmed) return false;
      if (deniedValues.has(trimmed.toLowerCase())) return true;
      if (trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (parsed && (parsed.analytics === false || deniedValues.has(String(parsed.analytics || '').toLowerCase()))) {
            return true;
          }
        } catch {
          return false;
        }
      }
      return false;
    };
    for (const key of ['pb_analytics_consent', 'analytics_consent', 'cookie_consent']) {
      try {
        if (isDenied(win.localStorage?.getItem(key))) return false;
      } catch {
        // Ignore storage errors.
      }
      try {
        const prefix = `${key}=`;
        const hit = (doc.cookie || '')
          .split(';')
          .map((part) => part.trim())
          .find((part) => part.startsWith(prefix));
        if (hit && isDenied(decodeURIComponent(hit.slice(prefix.length)))) return false;
      } catch {
        // Ignore cookie errors.
      }
    }
    return true;
  };

  const emit = (eventName, card, clickId) => {
    if (!hasConsent()) return;
    const targetProduct = card.dataset?.promoProduct || '';
    const placement = card.dataset?.promoPlacement || '';
    const position = Number.parseInt(card.dataset?.promoPosition || '0', 10);
    const locale = (card.dataset?.promoLocale || doc.documentElement?.lang || 'en').toLowerCase();
    if (!targetProduct || !placement || !Number.isInteger(position) || position < 1) return;

    const payload = {
      source_product: 'screen_privacy_blur',
      target_product: targetProduct,
      placement,
      position,
      variant: 'default',
      ...(clickId ? { click_id: clickId } : {}),
      locale,
    };

    try {
      if (win.posthog && typeof win.posthog.capture === 'function') {
        win.posthog.capture(eventName, payload);
      }
    } catch {
      // Ignore third-party errors.
    }
    win.__pbTelemetry?.track?.(eventName, payload);
  };

  const pageKey = `${win.location?.pathname || '/'}|${win.location?.search || ''}`;
  if (!win.__pbCrossPromoState || win.__pbCrossPromoState.pageKey !== pageKey) {
    win.__pbCrossPromoState = {
      pageKey,
      viewedKeys: new Set(),
    };
  }
  const viewedKeys = win.__pbCrossPromoState.viewedKeys;
  const timers = new Map();

  const clearCardTimer = (card) => {
    const timerId = timers.get(card);
    if (timerId !== undefined) {
      win.clearTimeout(timerId);
      timers.delete(card);
    }
  };

  let observer = null;
  if (typeof win.IntersectionObserver === 'function') {
    observer = new win.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const card = entry.target;
          const cardKey = `${card.dataset?.promoPlacement || ''}:${card.dataset?.promoProduct || ''}`;
          if (viewedKeys.has(cardKey)) {
            clearCardTimer(card);
            continue;
          }
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            if (!timers.has(card)) {
              const timerId = win.setTimeout(() => {
                timers.delete(card);
                if (viewedKeys.has(cardKey)) return;
                if (!hasConsent()) return;
                viewedKeys.add(cardKey);
                emit('cross_promo_viewed', card);
                observer?.unobserve(card);
              }, 1000);
              timers.set(card, timerId);
            }
          } else {
            clearCardTimer(card);
          }
        }
      },
      { threshold: [0, 0.5] },
    );

    for (const card of cards) {
      const cardKey = `${card.dataset?.promoPlacement || ''}:${card.dataset?.promoProduct || ''}`;
      if (!viewedKeys.has(cardKey)) {
        observer.observe(card);
      }
    }
  }

  const clickCleanups = cards.map((card) => {
    const onClick = (event) => {
      if (event && event.__pbCrossPromoHandled) return;
      if (event) event.__pbCrossPromoHandled = true;
      if (event?.type === 'auxclick' && event.button !== 1) return;
      emit('cross_promo_clicked', card, prepare(card, win, hasConsent()));
    };
    card.addEventListener('click', onClick);
    card.addEventListener('auxclick', onClick);
    return () => {
      card.removeEventListener('click', onClick);
      card.removeEventListener('auxclick', onClick);
    };
  });

  return () => {
    for (const timerId of timers.values()) {
      win.clearTimeout(timerId);
    }
    timers.clear();
    observer?.disconnect();
    for (const cleanup of clickCleanups) {
      cleanup();
    }
  };
}
