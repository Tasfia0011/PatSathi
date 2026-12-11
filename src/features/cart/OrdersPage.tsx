import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { ordersService } from '../../services/marketService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataStates';
import { formatCurrencyBdt, formatDate } from '../../utils/format';
import { useToast } from '../../components/ui/Toast';

export function OrdersPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: orders = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: () => (user ? ordersService.list(user, 'buyer') : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const handleCancelRequest = async (orderId: string) => {
    await ordersService.requestCancel(orderId, 'Requested by buyer before shipping');
    await queryClient.invalidateQueries({ queryKey: ['orders', user?.id] });
    showToast(t('market.cancelRequestSent'));
  };

  return (
    <DashboardLayout title={t('market.ordersTitle')}>
      {isLoading ? (
        <Skeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : orders.length === 0 ? (
        <EmptyState
          title={t('market.noOrdersYet')}
          action={
            <Link to="/marketplace">
              <Button>{t('landing.ctaMarket')}</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="card-surface space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0ECE1] pb-3">
                <div>
                  <p className="text-sm font-extrabold text-[#12372A]">{order.orderNumber}</p>
                  <p className="text-xs text-[#555F59]">
                    {t('market.sellerLabel')}: <span data-no-autolocalize="true">{order.shopName}</span> • {formatDate(order.createdAt, lang)}
                  </p>
                </div>
                <StatusBadge
                  status={order.status}
                  label={t(`market.orderStatus.${order.status}`)}
                />
              </div>

              <div className="space-y-2">
                {order.items.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between text-sm">
                    <Link
                      to={`/marketplace/${item.productId}`}
                      className="font-semibold text-[#12372A] hover:underline"
                    >
                      {item.productName} × {item.quantity}
                    </Link>
                    <span className="font-bold">
                      {formatCurrencyBdt(item.priceBdt * item.quantity, lang)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0ECE1] pt-3">
                <span className="text-sm font-extrabold text-[#12372A]">
                  {t('market.totalLabel')}: {formatCurrencyBdt(order.subtotalBdt, lang)}
                </span>

                {(order.status === 'pending' ||
                  order.status === 'confirmed' ||
                  order.status === 'processing') && (
                  <Button variant="ghost" onClick={() => void handleCancelRequest(order.id)}>
                    {t('market.requestCancel')}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
