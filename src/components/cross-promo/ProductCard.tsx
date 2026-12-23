import { useRef, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { getPromoProductCopy, hasCrossPromoAnalyticsConsent, preparePromoClick } from '@/data/crossPromo.mjs';
import type { PromoPlacement, PromoProduct } from './config';
import { trackPromoClicked, usePromoCardImpression } from './tracking';
import { buildPromoProductUrl } from './urlBuilder';

type ProductCardProps = {
  product: PromoProduct;
  placement: PromoPlacement;
  position: number;
  locale: string;
  pageKey: string;
};

type HandledMouseEvent = MouseEvent<HTMLAnchorElement> & {
  nativeEvent: globalThis.MouseEvent & { __pbCrossPromoHandled?: boolean };
};

export const ProductCard = ({
  product,
  placement,
  position,
  locale,
  pageKey,
}: ProductCardProps) => {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const copy = getPromoProductCopy(locale, product.translationKey);
  const destinationUrl = buildPromoProductUrl(product.url, placement, product.id);

  usePromoCardImpression(cardRef, {
    targetProduct: product.id,
    placement,
    position,
    locale,
    pageKey,
  });

  const handleClick = (event: HandledMouseEvent) => {
    if (event.nativeEvent.__pbCrossPromoHandled) return;
    event.nativeEvent.__pbCrossPromoHandled = true;
    trackPromoClicked({
      clickId: preparePromoClick(event.currentTarget, window, hasCrossPromoAnalyticsConsent()),
      targetProduct: product.id,
      placement,
      position,
      locale,
    });
  };

  return (
    <a
      ref={cardRef}
      href={destinationUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      onAuxClick={(event) => { if (event.button === 1) handleClick(event); }}
      className="m-cross-promo-card"
      data-cross-promo-card=""
      data-cross-promo-managed="react"
      data-promo-product={product.id}
      data-promo-placement={placement}
      data-promo-position={position}
      data-promo-locale={locale}
      data-accent={product.accent ?? 'teal'}
    >
      <div className="m-cross-promo-top">
        <img
          src={product.logo}
          alt=""
          aria-hidden="true"
          width={44}
          height={44}
          decoding="async"
          className="m-cross-promo-logo"
        />
        <span className="m-cross-promo-name">{product.name}</span>
      </div>
      <h3 className="m-cross-promo-headline">{copy.headline}</h3>
      <p className="m-cross-promo-desc">{copy.description}</p>
      <span className="m-cross-promo-cta" data-cross-promo-cta="">
        <span>{copy.cta}</span>
        <ArrowUpRight className="m-cross-promo-arrow" aria-hidden="true" />
      </span>
    </a>
  );
};
