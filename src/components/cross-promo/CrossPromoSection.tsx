import { useLocation } from 'react-router-dom';
import { getPromoSectionCopy } from '@/data/crossPromo.mjs';
import { getLocaleMeta, localeFromPath } from '@/data/locales.mjs';
import {
  getEnabledPromoProducts,
  products as defaultProducts,
  type PromoPlacement,
  type PromoProduct,
} from './config';
import { ProductCard } from './ProductCard';

type CrossPromoSectionProps = {
  placement: PromoPlacement;
  products?: PromoProduct[];
};

export const CrossPromoSection = ({
  placement,
  products = defaultProducts,
}: CrossPromoSectionProps) => {
  const { pathname, search } = useLocation();
  const enabledProducts = getEnabledPromoProducts(products);

  if (enabledProducts.length === 0) {
    return null;
  }

  const locale = getLocaleMeta(localeFromPath(pathname)).code;
  const sectionCopy = getPromoSectionCopy(locale, placement);
  const headingId = `cross-promo-heading-${placement}`;
  const isUninstall = placement === 'uninstall_page';
  const isSingle = enabledProducts.length === 1;
  const pageKey = `${pathname}|${search}`;

  return (
    <section
      className={`m-wrap m-cross-promo${isUninstall ? ' m-cross-promo--uninstall' : ''}`}
      aria-labelledby={headingId}
      data-cross-promo-section={placement}
    >
      <div className="m-cross-promo-header">
        <h2 id={headingId} className="m-cross-promo-heading">
          {sectionCopy.heading}
        </h2>
        <p className="m-cross-promo-subtitle">{sectionCopy.subtitle}</p>
      </div>
      <div className={`m-cross-promo-grid${isSingle ? ' m-cross-promo-grid--single' : ''}`}>
        {enabledProducts.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            placement={placement}
            position={index + 1}
            locale={locale}
            pageKey={pageKey}
          />
        ))}
      </div>
    </section>
  );
};
