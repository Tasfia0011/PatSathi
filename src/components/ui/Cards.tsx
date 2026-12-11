import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Sparkles } from 'lucide-react';
import type { Product, RawJuteBatch } from '../../types';
import {
  formatCurrencyBdt,
  formatDistrict,
  formatProductCategory,
  formatVariety,
  localizeSystemIdentity,
} from '../../utils/format';
import { DataLabel, StatusBadge } from './Badge';

export function Card({
  children,
  className = '',
  to,
}: {
  children: React.ReactNode;
  className?: string;
  to?: string;
}) {
  if (to) {
    return (
      <Link
        to={to}
        className={`card-surface block transition-shadow hover:shadow-md focus-visible:outline-none ${className}`}
      >
        {children}
      </Link>
    );
  }
  return <div className={`card-surface ${className}`}>{children}</div>;
}

export function ProductCard({ product }: { product: Product }) {
  const { i18n, t } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const title = lang === 'bn' && product.nameBn ? product.nameBn : product.name;

  return (
    <Link
      to={`/marketplace/${product.id}`}
      className="card-surface flex h-full flex-col overflow-hidden transition-transform hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F6EBD3]">
        <img
          src={product.images[0]}
          alt={title}
          className="h-full w-full object-cover"
        />
        {product.innovative && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#12372A] px-2.5 py-1 text-xs font-semibold text-[#F6EBD3]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {t('market.innovativeOnly')}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 p-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-[#1F6B45]">
            {formatProductCategory(product.category, lang)}
          </span>
          <h3 className="mt-1 line-clamp-2 text-base font-bold text-[#12372A]">{title}</h3>
          <p className="mt-1 text-xs text-[#555F59]">{product.shopName}</p>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-[#F0ECE1] pt-2.5">
          <span className="text-lg font-bold text-[#12372A]">
            {formatCurrencyBdt(product.priceBdt, lang)}
          </span>
          <span
            className={`text-xs font-semibold ${
              product.stock > 0 ? 'text-[#1F6B45]' : 'text-[#B3261E]'
            }`}
          >
            {product.stock > 0 ? `${product.stock} ${t('market.inStock')}` : t('market.outOfStock')}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function BatchCard({ batch }: { batch: RawJuteBatch }) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  return (
    <Link
      to={`/trading/${batch.id}`}
      className="card-surface flex h-full flex-col justify-between gap-3 p-4 transition-transform hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-[#555F59]">{batch.batchCode}</span>
            <h3 className="text-lg font-bold text-[#12372A]">
              {formatVariety(batch.variety, lang)} — {batch.quantity} {batch.unit}
            </h3>
          </div>
          <StatusBadge status={batch.status} />
        </div>

        {batch.photos[0] && (
          <img
            src={batch.photos[0]}
            alt={`${batch.variety} batch from ${batch.district}`}
            className="h-36 w-full rounded-xl object-cover"
          />
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#434A45]">
          <span className="inline-flex items-center gap-1 font-medium">
            <MapPin className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
            {formatDistrict(batch.district, lang)}
          </span>
          <span>•</span>
          <span data-no-autolocalize="true">{localizeSystemIdentity(batch.farmerName, lang)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {batch.gradeLabel && (
            <span className="rounded-lg bg-[#F6EBD3] px-2.5 py-1 text-xs font-bold text-[#12372A]">
              {batch.gradeLabel}
            </span>
          )}
          {batch.gradeSource !== 'Unavailable' && <DataLabel type={batch.gradeSource} />}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#F0ECE1] pt-2.5">
        <span className="text-xs text-[#555F59]">
          {lang === 'bn' ? 'প্রত্যাশিত দর' : 'Expected price'}
        </span>
        <span className="text-base font-bold text-[#1F6B45]">
          {formatCurrencyBdt(batch.expectedPriceBdt, lang)} / {batch.unit}
        </span>
      </div>
    </Link>
  );
}
