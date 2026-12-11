import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { cartService, productsService } from '../../services/marketService';
import { formatCurrencyBdt } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { EmptyState, Skeleton } from '../../components/ui/DataStates';

export function CartPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['cart-products'],
    queryFn: () => productsService.list({ includeUnapproved: true }),
  });

  const { data: cart = [] } = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => (user ? cartService.get(user.id) : []),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="card-surface p-8">
          <h1 className="text-xl font-bold text-[#12372A]">{t('market.cartTitle')}</h1>
          <p className="mt-2 text-sm text-[#4A534D]">Sign in to save items in your cart and place orders.</p>
          <Link to="/login" state={{ from: '/cart' }} className="mt-4 inline-block">
            <Button>{t('nav.login')}</Button>
          </Link>
        </div>
      </div>
    );
  }

  const enriched = cart
    .map((item) => ({
      ...item,
      product: products.find((p) => p.id === item.productId),
    }))
    .filter((i) => Boolean(i.product));

  const subtotal = enriched.reduce(
    (sum, item) => sum + (item.product?.priceBdt ?? 0) * item.quantity,
    0,
  );

  const updateQty = async (productId: string, qty: number) => {
    await cartService.updateQuantity(user.id, productId, qty);
    await queryClient.invalidateQueries({ queryKey: ['cart', user.id] });
  };

  const removeItem = async (productId: string) => {
    await cartService.remove(user.id, productId);
    await queryClient.invalidateQueries({ queryKey: ['cart', user.id] });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-[#12372A]">{t('market.cartTitle')}</h1>

      {isLoading ? (
        <Skeleton rows={2} />
      ) : enriched.length === 0 ? (
        <EmptyState
          title={t('market.cartEmpty')}
          action={
            <Link to="/marketplace">
              <Button>{t('landing.ctaMarket')}</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {enriched.map(({ product, quantity, customNote }) => {
              if (!product) return null;
              return (
                <div
                  key={product.id}
                  className="card-surface flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="h-20 w-20 rounded-xl object-cover"
                    />
                    <div>
                      <Link
                        to={`/marketplace/${product.id}`}
                        className="font-bold text-[#12372A] hover:underline"
                      >
                        {lang === 'bn' && product.nameBn ? product.nameBn : product.name}
                      </Link>
                      <p className="text-xs text-[#555F59]">{product.shopName}</p>
                      {customNote && (
                        <p className="text-xs text-[#1F6B45]">Note: {customNote}</p>
                      )}
                      <p className="mt-1 text-sm font-bold text-[#12372A]">
                        {formatCurrencyBdt(product.priceBdt, lang)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void updateQty(product.id, quantity - 1)}
                      className="h-10 w-10 rounded-lg border border-[#CFC9BA] font-bold"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => void updateQty(product.id, quantity + 1)}
                      disabled={quantity >= product.stock}
                      className="h-10 w-10 rounded-lg border border-[#CFC9BA] font-bold disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeItem(product.id)}
                      aria-label="Remove item"
                      className="ml-2 flex h-10 w-10 items-center justify-center rounded-lg text-[#B3261E] hover:bg-[#FDECEC]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <div className="card-surface space-y-4 p-5">
              <div className="flex items-center justify-between text-base font-bold text-[#12372A]">
                <span>{t('market.subtotal')}</span>
                <span>{formatCurrencyBdt(subtotal, lang)}</span>
              </div>
              <p className="text-xs text-[#555F59]">{t('market.splitOrderNote')}</p>
              <Button className="w-full" onClick={() => navigate('/checkout')}>
                {t('market.proceedCheckout')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
