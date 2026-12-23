import { useEffect, useRef, type RefObject } from 'react';
import {
  CROSS_PROMO_DEFAULT_VARIANT,
  CROSS_PROMO_IMPRESSION_DELAY_MS,
  CROSS_PROMO_IMPRESSION_THRESHOLD,
  createCrossPromoEventProperties,
  emitCrossPromoEvent,
  hasCrossPromoAnalyticsConsent,
  type PromoEventProperties,
  type PromoPlacement,
} from '@/data/crossPromo.mjs';

declare global {
  interface Window {
    __pbAnalyticsConsent?: boolean;
    __pbCrossPromoState?: {
      pageKey: string;
      viewedKeys: Set<string>;
    };
    posthog?: {
      capture?: (eventName: string, properties?: Record<string, unknown>) => void;
      has_opted_out_capturing?: () => boolean;
    };
  }
}

export type TrackPromoInput = {
  targetProduct: string;
  placement: PromoPlacement;
  position: number;
  locale: string;
  variant?: string;
};

function getPageViewedSet(pageKey: string): Set<string> {
  if (typeof window === 'undefined') return new Set<string>();
  if (!window.__pbCrossPromoState || window.__pbCrossPromoState.pageKey !== pageKey) {
    window.__pbCrossPromoState = {
      pageKey,
      viewedKeys: new Set<string>(),
    };
  }
  return window.__pbCrossPromoState.viewedKeys;
}

export function trackPromoViewed({
  targetProduct,
  placement,
  position,
  locale,
  variant = CROSS_PROMO_DEFAULT_VARIANT,
}: TrackPromoInput): boolean {
  const props: PromoEventProperties = createCrossPromoEventProperties({
    targetProduct,
    placement,
    position,
    locale,
    variant,
  });
  return emitCrossPromoEvent('cross_promo_viewed', props);
}

export function trackPromoClicked({
  clickId,
  targetProduct,
  placement,
  position,
  locale,
  variant = CROSS_PROMO_DEFAULT_VARIANT,
}: TrackPromoInput & { clickId?: string }): boolean {
  const props = createCrossPromoEventProperties({ targetProduct, placement, position, locale, variant });
  if (clickId) props.click_id = clickId;
  return emitCrossPromoEvent('cross_promo_clicked', props);
}

export function usePromoCardImpression(
  cardRef: RefObject<HTMLElement | null>,
  {
    targetProduct,
    placement,
    position,
    locale,
    pageKey,
  }: TrackPromoInput & { pageKey: string },
): void {
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const element = cardRef.current;
    if (!element || typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') {
      return;
    }

    const viewedKeys = getPageViewedSet(pageKey);
    const impressionKey = `${placement}:${targetProduct}`;
    if (viewedKeys.has(impressionKey)) {
      return;
    }

    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const observer = new window.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target !== element) continue;
          if (viewedKeys.has(impressionKey)) {
            clearTimer();
            return;
          }

          if (entry.isIntersecting && entry.intersectionRatio >= CROSS_PROMO_IMPRESSION_THRESHOLD) {
            if (timerRef.current === null) {
              timerRef.current = window.setTimeout(() => {
                timerRef.current = null;
                if (viewedKeys.has(impressionKey)) return;
                if (!hasCrossPromoAnalyticsConsent(window, document)) return;
                viewedKeys.add(impressionKey);
                trackPromoViewed({ targetProduct, placement, position, locale });
                observer.unobserve(element);
              }, CROSS_PROMO_IMPRESSION_DELAY_MS);
            }
          } else {
            clearTimer();
          }
        }
      },
      { threshold: [0, CROSS_PROMO_IMPRESSION_THRESHOLD] },
    );

    observer.observe(element);

    return () => {
      clearTimer();
      observer.disconnect();
    };
  }, [cardRef, locale, pageKey, placement, position, targetProduct]);
}
