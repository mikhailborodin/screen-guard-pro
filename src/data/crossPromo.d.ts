export type PromoPlacement = 'welcome_page' | 'uninstall_page';
export type PromoAccent = 'blue' | 'orange' | 'teal';

export type PromoProduct = {
  id: string;
  name: string;
  url: string;
  logo: string;
  translationKey: string;
  enabled: boolean;
  order: number;
  accent?: PromoAccent;
};

export type PromoEventProperties = {
  click_id?: string;
  source_product: 'screen_privacy_blur';
  target_product: string;
  placement: PromoPlacement;
  position: number;
  variant: string;
  locale: string;
};

export const CROSS_PROMO_SOURCE_PRODUCT: 'screen_privacy_blur';
export const CROSS_PROMO_DEFAULT_VARIANT: 'default';
export const CROSS_PROMO_IMPRESSION_THRESHOLD: number;
export const CROSS_PROMO_IMPRESSION_DELAY_MS: number;
export const PROMO_PRODUCTS: PromoProduct[];

export function getEnabledPromoProducts(products?: PromoProduct[]): PromoProduct[];
export function buildCrossPromoUrl(baseUrl: string, placement: PromoPlacement, productId: string): string;
export function getPromoSectionCopy(
  locale?: string,
  placement?: PromoPlacement,
): { heading: string; subtitle: string };
export function getPromoProductCopy(
  locale?: string,
  translationKey?: string,
): { headline: string; description: string; cta: string };
export function hasCrossPromoAnalyticsConsent(win?: Window, doc?: Document): boolean;
export function createCrossPromoEventProperties(input: {
  targetProduct: string;
  placement: PromoPlacement;
  position: number;
  locale?: string;
  variant?: string;
}): PromoEventProperties;
export function emitCrossPromoEvent(
  eventName: 'cross_promo_viewed' | 'cross_promo_clicked',
  properties: PromoEventProperties,
  options?: {
    win?: Window;
    doc?: Document;
    onTrack?: (eventName: 'cross_promo_viewed' | 'cross_promo_clicked', properties: PromoEventProperties) => void;
  },
): boolean;
export function crossPromoHtml(
  placement?: PromoPlacement,
  locale?: string,
  products?: PromoProduct[],
): string;
export function initializeCrossPromo(root?: ParentNode): () => void;
export function preparePromoClick(card: HTMLAnchorElement, win: Window, consent: boolean): string | undefined;
