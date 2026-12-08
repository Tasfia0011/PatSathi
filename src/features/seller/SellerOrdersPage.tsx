import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { ordersService } from '../../services/marketService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, Skeleton } from '../../components/ui/DataStates';
import { formatCurrencyBdt, formatDate } from '../../utils/format';
import { useToast } from '../../components/ui/Toast';
import type { OrderStatus } from '../../types';

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: 'confirmed',
  confirmed: 'processing',
  processing: 'shipped',
  shipped: 'delivered',
};

export function SellerOrdersPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['seller-orders', user?.id],
    queryFn: () => (user ? ordersService.list(user, 'seller') : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const updateOrder = async (orderId: string, status: OrderStatus) => {
    await ordersService.updateStatus(orderId, status);
    await queryClient.invalidateQueries({ queryKey: ['seller-orders', user?.id] });
    await queryClient.invalidateQueries({ queryKey: ['orders'] });
    showToast(`Order status updated to ${status}`);
  };

  return (
    <DashboardLayout title={t('seller.manageOrders')}>
      {isLoading ? (
        <Skeleton rows={3} />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders received yet" />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const nextStatus = NEXT_STATUS[order.status];
            return (
              <div key={order.id} className="card-surface space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0ECE1] pb-3">
                  <div>
                    <p className="font-extrabold text-[#12372A]">{order.orderNumber}</p>
                    <p className="text-xs text-[#555F59]">
                      Buyer: {order.buyerName} ({order.buyerPhone}) •{' '}
                      {formatDate(order.createdAt, lang)}
                    </p>
                    <p className="text-xs text-[#434A45]">Address: {order.shippingAddress}</p>
                  </div>
                  <StatusBadge
                    status={order.status}
                    label={t(`market.orderStatus.${order.status}`)}
                  />
                </div>

                <div className="space-y-1 text-sm">
                  {order.items.map((item) => (
                    <div key={item.productId} className="flex justify-between">
                      <span>
                        {item.productName} × {item.quantity}
                      </span>
                      <span className="font-bold">
                        {formatCurrencyBdt(item.priceBdt * item.quantity, lang)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE1] pt-3">
                  <span className="font-extrabold text-[#12372A]">
                    Subtotal: {formatCurrencyBdt(order.subtotalBdt, lang)}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {nextStatus && (
                      <Button onClick={() => void updateOrder(order.id, nextStatus)}>
                        Mark as {nextStatus}
                      </Button>
                    )}
                    {order.status === 'cancel_requested' && (
                      <Button
                        variant="danger"
                        onClick={() => void updateOrder(order.id, 'cancelled')}
                      >
                        Approve cancellation
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
