import { buildCrossPromoUrl } from '@/data/crossPromo.mjs';
import type { PromoPlacement } from './config';

export function buildPromoProductUrl(
  baseUrl: string,
  placement: PromoPlacement,
  productId: string,
): string {
  return buildCrossPromoUrl(baseUrl, placement, productId);
}
