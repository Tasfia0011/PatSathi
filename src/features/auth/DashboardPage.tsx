import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Award,
  ClipboardCheck,
  Package,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/DataStates';
import { expertService, sampleService } from '../../services/sampleService';
import {
  cartService,
  customRequestService,
  ordersService,
  productsService,
} from '../../services/marketService';
import { tradingService } from '../../services/tradingService';
import { adminService } from '../../services/adminService';
import { formatCurrencyBdt } from '../../utils/format';

export function DashboardPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  const { data: samples = [], isLoading: loadingSamples } = useQuery({
    queryKey: ['dash-samples', user?.id],
    queryFn: () => (user ? sampleService.list(user) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const { data: batches = [] } = useQuery({
    queryKey: ['dash-batches'],
    queryFn: () => tradingService.listBatches(),
    enabled: Boolean(user),
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['dash-requests', user?.id],
    queryFn: () => (user ? tradingService.listRequests(user) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['dash-orders', user?.id],
    queryFn: () => (user ? ordersService.list(user, 'buyer') : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const { data: sellerOrders = [] } = useQuery({
    queryKey: ['dash-seller-orders', user?.id],
    queryFn: () => (user ? ordersService.list(user, 'seller') : Promise.resolve([])),
    enabled: Boolean(user && user.sellerStatus === 'approved'),
  });

  const { data: sellerProducts = [] } = useQuery({
    queryKey: ['dash-seller-products', user?.id],
    queryFn: () => (user ? productsService.listBySeller(user.id) : Promise.resolve([])),
    enabled: Boolean(user && user.sellerStatus === 'approved'),
  });

  const { data: expertQueue = [] } = useQuery({
    queryKey: ['dash-expert-queue'],
    queryFn: () => expertService.queue(),
    enabled: Boolean(user && (user.role === 'grader' || user.role === 'admin')),
  });

  const { data: adminStats } = useQuery({
    queryKey: ['dash-admin-stats'],
    queryFn: () => adminService.getStats(),
    enabled: Boolean(user && user.role === 'admin'),
  });

  const { data: customReqs = [] } = useQuery({
    queryKey: ['dash-custom-reqs'],
    queryFn: () => customRequestService.list(),
    enabled: Boolean(user),
  });

  const { data: cart = [] } = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => (user ? cartService.get(user.id) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  if (!user) return null;

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <DashboardLayout
      title={`${t('nav.dashboard')} — ${user.name}`}
      subtitle={`${t(`roles.${user.role}`)}${user.district ? ` • ${user.district}` : ''}`}
    >
      {loadingSamples ? (
        <Skeleton rows={2} />
      ) : (
        <div className="space-y-6">
          {/* Farmer Cards */}
          {user.role === 'farmer' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Link to="/quality/new" className="card-surface bg-[#E3F1E8]/60 p-5 hover:shadow-md">
                  <Award className="h-6 w-6 text-[#1F6B45]" aria-hidden="true" />
                  <p className="mt-3 text-lg font-bold text-[#12372A]">{t('quality.newSample')}</p>
                  <p className="mt-1 text-xs text-[#434A45]">
                    {isBn ? 'নির্দেশিত মান মূল্যায়ন শুরু করুন' : 'Start guided quality assessment'}
                  </p>
                </Link>

                <Link to="/quality" className="card-surface p-5 hover:shadow-md">
                  <p className="text-xs font-semibold uppercase text-[#555F59]">
                    {isBn ? 'আমার প্রতিবেদন' : 'My Reports'}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#12372A]">{samples.length}</p>
                  <p className="mt-1 text-xs text-[#1F6B45]">
                    {isBn ? 'মান পাসপোর্ট দেখুন →' : 'View quality passports →'}
                  </p>
                </Link>

                <Link to="/trading/new" className="card-surface p-5 hover:shadow-md">
                  <p className="text-xs font-semibold uppercase text-[#555F59]">
                    {isBn ? 'আমার ব্যাচসমূহ' : 'My Batches'}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#12372A]">
                    {batches.filter((b) => b.farmerId === user.id).length}
                  </p>
                  <p className="mt-1 text-xs text-[#1F6B45]">
                    {isBn ? 'কাঁচা পাটের ব্যাচ প্রকাশ করুন →' : 'Publish raw-jute listing →'}
                  </p>
                </Link>

                <Link to="/requests" className="card-surface p-5 hover:shadow-md">
                  <p className="text-xs font-semibold uppercase text-[#555F59]">
                    {isBn ? 'নতুন অনুরোধ' : 'New Requests'}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#12372A]">
                    {requests.filter((r) => r.farmerId === user.id && r.status === 'pending').length}
                  </p>
                  <p className="mt-1 text-xs text-[#1F6B45]">
                    {isBn ? 'ক্রেতার প্রস্তাব দেখুন →' : 'Review buyer offers →'}
                  </p>
                </Link>
              </div>

              <div className="card-surface p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#12372A]">
                    {isBn ? 'সাম্প্রতিক নমুনা প্রতিবেদন' : 'Recent Sample Reports'}
                  </h2>
                  <Link to="/quality/new">
                    <Button>
                      <Plus className="h-4 w-4" />
                      {t('quality.newSample')}
                    </Button>
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {samples.slice(0, 4).map((s) => (
                    <Link
                      key={s.id}
                      to={`/quality/${s.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E0D5] p-3 hover:bg-[#FBF9F4]"
                    >
                      <div>
                        <p className="font-bold text-[#12372A]">
                          {s.sampleCode} — {s.variety}
                        </p>
                        <p className="text-xs text-[#555F59]">{s.district}</p>
                      </div>
                      <StatusBadge status={s.status} />
                    </Link>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Buyer Cards */}
          {user.role === 'buyer' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Link to="/orders" className="card-surface p-5 hover:shadow-md">
                <ShoppingBag className="h-6 w-6 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-3 text-xs font-semibold uppercase text-[#555F59]">
                  {t('nav.orders')}
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[#12372A]">{orders.length}</p>
                <p className="mt-1 text-xs text-[#1F6B45]">
                  {isBn ? 'অর্ডার ট্র্যাক করুন →' : 'Track purchases →'}
                </p>
              </Link>

              <Link to="/cart" className="card-surface p-5 hover:shadow-md">
                <ShoppingCart className="h-6 w-6 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-3 text-xs font-semibold uppercase text-[#555F59]">
                  {isBn ? 'কার্টের পণ্য' : 'Cart Items'}
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[#12372A]">{cartCount}</p>
                <p className="mt-1 text-xs text-[#1F6B45]">
                  {isBn ? 'কার্টে যান →' : 'Go to cart →'}
                </p>
              </Link>

              <Link to="/custom-requests" className="card-surface p-5 hover:shadow-md">
                <Package className="h-6 w-6 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-3 text-xs font-semibold uppercase text-[#555F59]">
                  {t('nav.customRequests')}
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[#12372A]">
                  {customReqs.filter((c) => c.buyerId === user.id).length}
                </p>
                <p className="mt-1 text-xs text-[#1F6B45]">
                  {isBn ? 'বাল্ক বা কাস্টম পণ্যের অনুরোধ করুন →' : 'Request bulk or custom items →'}
                </p>
              </Link>
            </div>
          )}

          {/* Approved Seller Summary (accessible when sellerStatus === 'approved') */}
          {user.sellerStatus === 'approved' && (
            <div className="card-surface border-[#1F6B45]/40 bg-[#E3F1E8]/35 p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Store className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                  <h2 className="text-lg font-extrabold text-[#12372A]">
                    {t('seller.dashboardTitle')}
                  </h2>
                </div>
                <Link to="/seller">
                  <Button variant="secondary">
                    {isBn ? 'বিক্রেতা কেন্দ্র খুলুন' : 'Open Seller Hub'}
                  </Button>
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-white p-3.5">
                  <p className="text-xs text-[#555F59]">
                    {isBn ? 'সক্রিয় পণ্য' : 'Active Products'}
                  </p>
                  <p className="text-2xl font-extrabold text-[#12372A]">
                    {sellerProducts.filter((p) => !p.archived).length}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5">
                  <p className="text-xs text-[#555F59]">
                    {isBn ? 'অপেক্ষমাণ অর্ডার' : 'Pending Orders'}
                  </p>
                  <p className="text-2xl font-extrabold text-[#12372A]">
                    {
                      sellerOrders.filter(
                        (o) => o.status !== 'delivered' && o.status !== 'cancelled',
                      ).length
                    }
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5">
                  <p className="text-xs text-[#555F59]">
                    {isBn ? 'সম্পন্ন বিক্রয়' : 'Completed Sales'}
                  </p>
                  <p className="text-2xl font-extrabold text-[#1F6B45]">
                    {formatCurrencyBdt(
                      sellerOrders
                        .filter((o) => o.status === 'delivered')
                        .reduce((s, o) => s + o.subtotalBdt, 0),
                      lang,
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Trader Cards */}
          {user.role === 'trader' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Link to="/trading" className="card-surface p-5 hover:shadow-md">
                <Truck className="h-6 w-6 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-3 text-xs font-semibold uppercase text-[#555F59]">
                  {isBn ? 'সক্রিয় কাঁচা পাটের ব্যাচ' : 'Active Raw-Jute Batches'}
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[#12372A]">{batches.length}</p>
                <p className="mt-1 text-xs text-[#1F6B45]">
                  {isBn ? 'কাঁচা পাট দেখুন →' : 'Browse raw jute →'}
                </p>
              </Link>

              <Link to="/quality/compare" className="card-surface p-5 hover:shadow-md">
                <Award className="h-6 w-6 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-3 text-xs font-semibold uppercase text-[#555F59]">
                  {t('nav.compare')}
                </p>
                <p className="mt-1 text-lg font-bold text-[#12372A]">
                  {isBn ? '৩টি পর্যন্ত নমুনা তুলনা করুন' : 'Compare up to 3 samples'}
                </p>
                <p className="mt-1 text-xs text-[#1F6B45]">
                  {isBn ? 'তুলনা খুলুন →' : 'Open comparison →'}
                </p>
              </Link>

              <Link to="/requests" className="card-surface p-5 hover:shadow-md">
                <ClipboardCheck className="h-6 w-6 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-3 text-xs font-semibold uppercase text-[#555F59]">
                  {isBn ? 'আমার প্রস্তাবসমূহ' : 'My Offers'}
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[#12372A]">
                  {requests.filter((r) => r.buyerId === user.id).length}
                </p>
                <p className="mt-1 text-xs text-[#1F6B45]">
                  {isBn ? 'অনুরোধের অবস্থা দেখুন →' : 'View request statuses →'}
                </p>
              </Link>
            </div>
          )}

          {/* Grader Cards */}
          {user.role === 'grader' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Link to="/expert" className="card-surface bg-[#F6EBD3]/55 p-6 hover:shadow-md">
                <p className="text-xs font-semibold uppercase text-[#8A5300]">
                  {t('expert.pendingCount')}
                </p>
                <p className="mt-2 text-3xl font-extrabold text-[#12372A]">
                  {
                    expertQueue.filter(
                      (s) => s.status === 'submitted' || s.status === 'under_review',
                    ).length
                  }
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#1F6B45]">
                  {isBn ? 'পর্যালোচনা তালিকা খুলুন' : 'Open review queue'} <ArrowRight className="h-4 w-4" />
                </span>
              </Link>

              <Link to="/expert" className="card-surface p-6 hover:shadow-md">
                <p className="text-xs font-semibold uppercase text-[#555F59]">
                  {t('expert.reviewedCount')}
                </p>
                <p className="mt-2 text-3xl font-extrabold text-[#12372A]">
                  {
                    expertQueue.filter(
                      (s) =>
                        s.status === 'expert_confirmed' || s.status === 'needs_better_sample',
                    ).length
                  }
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#1F6B45]">
                  {isBn ? 'সম্পন্ন পর্যালোচনা দেখুন' : 'View completed reviews'} <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>
          )}

          {/* Admin Cards */}
          {user.role === 'admin' && adminStats && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Link to="/admin/users" className="card-surface p-5 hover:shadow-md">
                <Users className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-2 text-xs text-[#555F59]">{isBn ? 'ব্যবহারকারী' : 'Users'}</p>
                <p className="text-2xl font-extrabold text-[#12372A]">{adminStats.usersCount}</p>
              </Link>
              <Link to="/admin/sellers" className="card-surface bg-[#F6EBD3]/50 p-5 hover:shadow-md">
                <Store className="h-5 w-5 text-[#8A5300]" aria-hidden="true" />
                <p className="mt-2 text-xs text-[#555F59]">
                  {isBn ? 'অপেক্ষমাণ বিক্রেতা অনুমোদন' : 'Pending Seller Approvals'}
                </p>
                <p className="text-2xl font-extrabold text-[#12372A]">
                  {adminStats.pendingSellers}
                </p>
              </Link>
              <Link to="/admin/products" className="card-surface p-5 hover:shadow-md">
                <Package className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-2 text-xs text-[#555F59]">
                  {isBn ? 'মার্কেটপ্লেস পণ্য' : 'Marketplace Products'}
                </p>
                <p className="text-2xl font-extrabold text-[#12372A]">
                  {adminStats.productsCount}
                </p>
              </Link>
              <Link to="/admin" className="card-surface p-5 hover:shadow-md">
                <ClipboardCheck className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
                <p className="mt-2 text-xs text-[#555F59]">
                  {isBn ? 'নমুনা / ব্যাচ' : 'Samples / Batches'}
                </p>
                <p className="text-2xl font-extrabold text-[#12372A]">
                  {adminStats.samplesCount} / {adminStats.batchesCount}
                </p>
              </Link>
            </div>
          )}

          {/* Farmers Community Quick Access */}
          <div className="card-surface flex flex-wrap items-center justify-between gap-4 bg-[#E3F1E8]/45 p-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#12372A] text-[#CDE649]">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#12372A]">
                  {t('community.title')}
                </h2>
                <p className="mt-0.5 text-xs text-[#434A45]">{t('community.subtitle')}</p>
              </div>
            </div>
            <Link to="/community">
              <Button variant="primary">
                {t('nav.community')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
