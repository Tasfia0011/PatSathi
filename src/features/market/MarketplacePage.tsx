import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { productsService } from '../../services/marketService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { formatProductCategory } from '../../utils/format';
import { ProductCard } from '../../components/ui/Cards';
import { Input, Select } from '../../components/ui/FormFields';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataStates';
import type { ProductCategory } from '../../types';

const CATEGORIES: Array<ProductCategory | 'All'> = [
  'All',
  'Fashion',
  'Home Décor',
  'Furniture',
  'Packaging',
  'Lifestyle',
  'Innovative',
];

export function MarketplacePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | 'All'>('All');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [innovativeOnly, setInnovativeOnly] = useState(searchParams.get('innovative') === '1');

  const { data: products = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['products', search, category, maxPrice, sort, featuredOnly, innovativeOnly],
    queryFn: () =>
      productsService.list({
        search,
        category,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        sort,
        featuredOnly,
        innovativeOnly,
      }),
  });

  return (
    <DashboardLayout showHeroBanner={false} hidePageHeader>
      <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-[#12372A] sm:text-3xl">
          {t('market.title')}
        </h1>
        <p className="mt-1 text-sm text-[#4A534D]">{t('market.subtitle')}</p>
      </div>

      {/* Filters */}
      <div className="card-surface mb-6 space-y-4 p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <Input
              label={t('common.search')}
              placeholder={t('market.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Input
            label={t('market.priceFilter')}
            type="number"
            placeholder={t('market.pricePlaceholder')}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
          <Select
            label={t('market.sortLabel')}
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
          >
            <option value="newest">{t('market.sortNewest')}</option>
            <option value="price_asc">{t('market.sortPriceLow')}</option>
            <option value="price_desc">{t('market.sortPriceHigh')}</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold transition-colors ${
                category === cat
                  ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
                  : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
              }`}
            >
              {cat === 'All' ? t('common.all') : formatProductCategory(cat, lang)}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setFeaturedOnly((v) => !v)}
            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold ${
              featuredOnly
                ? 'border-[#C8962E] bg-[#F6EBD3] text-[#12372A]'
                : 'border-[#CFC9BA] bg-white text-[#4A534D]'
            }`}
          >
            {t('market.featuredOnly')}
          </button>

          <button
            type="button"
            onClick={() => setInnovativeOnly((v) => !v)}
            className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold ${
              innovativeOnly
                ? 'border-[#12372A] bg-[#12372A] text-[#F6EBD3]'
                : 'border-[#CFC9BA] bg-white text-[#4A534D]'
            }`}
          >
            {t('market.innovativeOnly')}
          </button>
        </div>
      </div>

      {isLoading ? (
        <Skeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : products.length === 0 ? (
        <EmptyState
          title={t('market.noMatchingTitle')}
          description={t('market.noMatchingDesc')}
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setMaxPrice('');
                setFeaturedOnly(false);
                setInnovativeOnly(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1F6B45] px-4 text-sm font-semibold text-white"
            >
              <Search className="h-4 w-4" />
              {t('market.resetFilters')}
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
      </div>
    </DashboardLayout>
  );
}
