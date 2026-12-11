import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Award,
  ClipboardList,
  Factory,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Package,
  Recycle,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  User,
  UserPlus,
  Users,
  Waves,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { formatDistrict, localizeSystemIdentity } from '../../utils/format';
import { Drawer } from '../ui/Modal';

let savedDesktopSidebarScrollTop = 0;

interface SidebarLinkItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function DashboardLayout({
  title,
  subtitle,
  badge,
  icon: BannerIcon,
  showHeroBanner = true,
  hidePageHeader = false,
  children,
}: {
  title?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  showHeroBanner?: boolean;
  hidePageHeader?: boolean;
  children: React.ReactNode;
}) {
  const { user, signOut } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const desktopSidebarRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (desktopSidebarRef.current) {
      desktopSidebarRef.current.scrollTop = savedDesktopSidebarScrollTop;
    }
  }, [user?.id]);

  const renderHeaderBanner = () => {
    if (hidePageHeader || !title) {
      return null;
    }
    const HeaderIcon = BannerIcon ?? Leaf;
    if (!showHeroBanner) {
      return (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#12372A] sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-[#4A534D]">{subtitle}</p>}
          </div>
          {badge}
        </div>
      );
    }

    const localizedDistrict = formatDistrict(user?.district, lang);

    return (
      <div className="relative mb-6 overflow-hidden rounded-2xl border border-[#1F6B45]/20 bg-gradient-to-r from-[#E3F1E8] via-[#EDF6EF] to-[#F6EBD3]/75 p-5 shadow-xs sm:p-6">
        <img
          src="/images/jute/jute-fibre.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-56 object-cover opacity-30 [mask-image:linear-gradient(to_left,black,transparent)] md:block"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#12372A] text-[#CDE649] shadow-xs">
              <HeaderIcon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#12372A] sm:text-2xl">{title}</h1>
              {subtitle && <p className="mt-0.5 text-sm text-[#313A34]">{subtitle}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {badge}
            {localizedDistrict && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#1F6B45]/25 bg-white/90 px-3 py-1 text-xs font-bold text-[#12372A]">
                <MapPin className="h-3.5 w-3.5 text-[#1F6B45]" aria-hidden="true" />
                <span>{localizedDistrict}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Dashboard & role-specific workspace tools
  const toolNavItems: SidebarLinkItem[] = [];
  if (user) {
    toolNavItems.push(
      { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
      { to: '/community', label: t('nav.community'), icon: Users },
    );

    if (user.role === 'farmer' || user.role === 'trader' || user.role === 'admin') {
      toolNavItems.push(
        { to: '/quality', label: t('nav.quality'), icon: Award },
        { to: '/quality/intelligence', label: t('nav.qualityIntel'), icon: Sparkles },
        { to: '/processing', label: t('nav.processing'), icon: Waves },
        { to: '/sustainability', label: t('nav.sustainability'), icon: Recycle },
        { to: '/mill', label: t('nav.mill'), icon: Factory },
        { to: '/trading/intelligence', label: t('nav.tradingIntel'), icon: Truck },
        { to: '/quality/compare', label: t('nav.compare'), icon: Scale },
        { to: '/requests', label: t('nav.requests'), icon: Truck },
      );
    }

    if (user.role === 'farmer') {
      toolNavItems.push(
        { to: '/trading/new', label: t('trading.publishBatch'), icon: Package },
        { to: '/sensors', label: t('nav.sensors'), icon: Activity },
      );
    }

    if (user.role === 'buyer' || user.role === 'trader' || user.role === 'admin') {
      toolNavItems.push(
        { to: '/orders', label: t('nav.orders'), icon: ShoppingBag },
        { to: '/custom-requests', label: t('nav.customRequests'), icon: ClipboardList },
      );
    }

    if (user.sellerStatus === 'approved') {
      toolNavItems.push(
        { to: '/seller', label: t('nav.seller'), icon: Store },
        { to: '/seller/products', label: t('seller.manageProducts'), icon: Package },
        { to: '/seller/orders', label: t('seller.manageOrders'), icon: ClipboardList },
      );
    } else if (user.role !== 'admin' && user.role !== 'grader') {
      toolNavItems.push({ to: '/seller/apply', label: t('nav.sellerApply'), icon: Store });
    }

    if (user.role === 'grader' || user.role === 'admin') {
      toolNavItems.push({ to: '/expert', label: t('nav.expert'), icon: ShieldCheck });
    }

    if (user.role === 'admin') {
      toolNavItems.push({ to: '/admin', label: t('nav.admin'), icon: Settings });
    }

    toolNavItems.push({ to: '/profile', label: t('nav.profile'), icon: User });
  }

  const displayName = user ? localizeSystemIdentity(user.name, lang) : '';
  const localizedDistrict = user ? formatDistrict(user.district, lang) : '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const renderLinkItem = (item: SidebarLinkItem, onClick?: () => void) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end
        onClick={() => {
          if (desktopSidebarRef.current) {
            savedDesktopSidebarScrollTop = desktopSidebarRef.current.scrollTop;
          }
          onClick?.();
        }}
        className={({ isActive }) =>
          `flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
            isActive
              ? 'bg-[#1F6B45] text-white shadow-xs'
              : 'text-[#12372A] hover:bg-[#E3F1E8]'
          }`
        }
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{item.label}</span>
      </NavLink>
    );
  };

  const renderLinks = (onClick?: () => void) => (
    <div className="flex flex-col gap-1">
      {user ? (
        <div className="space-y-1">
          {toolNavItems.map((item) => renderLinkItem(item, onClick))}
          <button
            type="button"
            onClick={async () => {
              onClick?.();
              await signOut();
              navigate('/');
            }}
            className="mt-2 flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[#B3261E] hover:bg-[#FDECEC] cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2 pt-1">
          <Link
            to="/login"
            onClick={onClick}
            className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#CFC9BA] bg-white px-3 py-2 text-sm font-bold text-[#12372A] hover:bg-[#E3F1E8]"
          >
            <LogIn className="h-4 w-4 shrink-0 text-[#1F6B45]" aria-hidden="true" />
            <span>{t('nav.login')}</span>
          </Link>
          <Link
            to="/signup"
            onClick={onClick}
            className="flex min-h-[42px] items-center gap-2.5 rounded-xl border border-[#12372A]/20 bg-[#CDE649] px-3 py-2 text-sm font-extrabold text-[#12372A] hover:bg-[#bdd838]"
          >
            <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('nav.signup')}</span>
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Desktop Side Menu */}
        <aside className="hidden w-64 shrink-0 lg:block no-print">
          <div
            ref={desktopSidebarRef}
            onScroll={() => {
              if (desktopSidebarRef.current) {
                savedDesktopSidebarScrollTop = desktopSidebarRef.current.scrollTop;
              }
            }}
            className="card-surface sticky top-24 space-y-4 p-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
          >
            {user ? (
              <div className="flex items-center gap-3 border-b border-[#E5E0D5] pb-3.5">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    className="h-10 w-10 rounded-full border border-[#1F6B45]/30 object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#12372A] text-xs font-extrabold text-[#CDE649]">
                    {initials || 'PS'}
                  </div>
                )}
                <div className="min-w-0">
                  <p data-no-autolocalize="true" className="truncate text-sm font-extrabold text-[#12372A]">
                    {displayName}
                  </p>
                  <p className="text-xs font-semibold text-[#1F6B45]">
                    {t(`roles.${user.role}`)}
                    {localizedDistrict ? ` • ${localizedDistrict}` : ''}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1F6B45]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1F6B45]" />
                    {isBn ? 'অনলাইন' : 'Online'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="border-b border-[#E5E0D5] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#12372A] text-[#CDE649]">
                    <Leaf className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#12372A]">
                      {isBn ? t('brand.nameBn') : t('brand.name')}
                    </p>
                    <p className="text-[11px] font-semibold text-[#1F6B45]">
                      {t('brand.tagline')}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-[#4A534D]">{t('nav.guestBanner')}</p>
              </div>
            )}

            {renderLinks()}

            <div className="rounded-xl bg-[#E3F1E8]/70 p-3 text-xs text-[#12372A]">
              <div className="flex items-center gap-2 font-extrabold">
                <Leaf className="h-4 w-4 shrink-0 text-[#1F6B45]" aria-hidden="true" />
                <span>{isBn ? 'সবুজ আগামী' : 'Greener Tomorrow'}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#313A34]">
                {isBn
                  ? 'পাটসাথীর সাথে স্বচ্ছ পাট গ্রেডিং ও টেকসই বাণিজ্য।'
                  : 'Transparent jute grading & sustainable trade with PatShathi.'}
              </p>
            </div>
          </div>
        </aside>

        {/* Main Panel */}
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex justify-end lg:hidden no-print">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CFC9BA] bg-white px-3.5 text-sm font-semibold text-[#12372A]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'ড্যাশবোর্ড মেনু' : 'Dashboard Menu'}</span>
            </button>
          </div>

          {renderHeaderBanner()}

          {children}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={user ? displayName : `${t('brand.name')} (${t('brand.nameBn')})`}
        scrollKey="dashboard-drawer"
      >
        {renderLinks(() => setDrawerOpen(false))}
      </Drawer>
    </div>
  );
}
