import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { ordersService, productsService } from '../../services/marketService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/DataStates';
import { formatCurrencyBdt } from '../../utils/format';

export function SellerDashboardPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['seller-products', user?.id],
    queryFn: () => (user ? productsService.listBySeller(user.id) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['seller-orders', user?.id],
    queryFn: () => (user ? ordersService.list(user, 'seller') : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const activeProducts = products.filter((p) => !p.archived);
  const pendingOrders = orders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled',
  );
  const completedOrders = orders.filter((o) => o.status === 'delivered');
  const totalSales = completedOrders.reduce((s, o) => s + o.subtotalBdt, 0);

  return (
    <DashboardLayout title={t('seller.dashboardTitle')}>
      {isLoading ? (
        <Skeleton rows={2} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-surface p-5">
              <p className="text-xs font-semibold text-[#555F59]">Listed / Active Products</p>
              <p className="mt-1 text-3xl font-extrabold text-[#12372A]">
                {products.length} / {activeProducts.length}
              </p>
            </div>
            <div className="card-surface p-5">
              <p className="text-xs font-semibold text-[#555F59]">Pending Orders</p>
              <p className="mt-1 text-3xl font-extrabold text-[#8A5300]">
                {pendingOrders.length}
              </p>
            </div>
            <div className="card-surface p-5">
              <p className="text-xs font-semibold text-[#555F59]">Completed Orders</p>
              <p className="mt-1 text-3xl font-extrabold text-[#1F6B45]">
                {completedOrders.length}
              </p>
            </div>
            <div className="card-surface p-5">
              <p className="text-xs font-semibold text-[#555F59]">Delivered Sales</p>
              <p className="mt-1 text-2xl font-extrabold text-[#12372A]">
                {formatCurrencyBdt(totalSales, lang)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/seller/products">
              <Button>{t('seller.manageProducts')}</Button>
            </Link>
            <Link to="/seller/orders">
              <Button variant="secondary">{t('seller.manageOrders')}</Button>
            </Link>
            <Link to="/custom-requests">
              <Button variant="ghost">{t('nav.customRequests')}</Button>
            </Link>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
