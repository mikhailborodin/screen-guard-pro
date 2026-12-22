import {
  getEnabledPromoProducts,
  PROMO_PRODUCTS,
  type PromoAccent,
  type PromoPlacement,
  type PromoProduct,
} from '@/data/crossPromo.mjs';

export type { PromoAccent, PromoPlacement, PromoProduct };

export const products: PromoProduct[] = PROMO_PRODUCTS;

export { getEnabledPromoProducts };
