import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  ChevronDown,
  Clock,
  Home,
  LayoutDashboard,
  Leaf,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { cartService } from '../../services/marketService';
import { adminService } from '../../services/adminService';
import { Drawer, Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { formatDate, formatDistrict, localizeSystemIdentity } from '../../utils/format';
import { useToast } from '../ui/Toast';
import { AutoLocalize } from '../../i18n/AutoLocalize';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const { user, signOut, setLanguage } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const onAuthRoute = pathname === '/login' || pathname === '/signup';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAccountMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [accountMenuOpen]);

  const { data: cart = [] } = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => (user ? cartService.get(user.id) : []),
    enabled: Boolean(user),
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => (user ? adminService.listNotifications(user.id) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const toggleLanguage = () => {
    void setLanguage(lang === 'en' ? 'bn' : 'en');
  };

  const displayFullName = user ? localizeSystemIdentity(user.name, lang) : '';
  const displayFirstName = displayFullName.split(' ')[0] || displayFullName;
  const displayDistrict = user ? formatDistrict(user.district, lang) : '';

  const desktopLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/quality', label: t('nav.quality') },
    { to: '/marketplace', label: t('nav.marketplace') },
    { to: '/trading', label: t('nav.trading') },
    { to: '/community', label: t('nav.community') },
    { to: '/guides', label: t('nav.guides') },
    { to: '/insights', label: t('nav.insights') },
  ];

  const handleMarkAllRead = async () => {
    if (!user) return;
    await adminService.markAllNotificationsRead(user.id);
    await queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F4] text-[#1E2420]">
      {/* Reference Top Dark Forest Green Utility Bar */}
      <div className="hidden bg-[#12372A] px-4 py-2 text-xs text-[#E3F1E8] md:block no-print">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <p>
            {t('brand.tagline')}{' '}
            <Link to="/quality/new" className="font-bold text-[#CDE649] underline-offset-2 hover:underline">
              {t('landing.ctaQuality')}
            </Link>
          </p>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#CDE649]" aria-hidden="true" />
              support@patshathi.bd
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#CDE649]" aria-hidden="true" />
              {lang === 'bn' ? 'শনি–বৃহঃ: সকাল ৯টা–সন্ধ্যা ৬টা' : 'Sat–Thu: 9am–6pm'}
            </span>
          </div>
        </div>
      </div>

      {/* Main White Navbar (Brand Left, Links Center, Cart + Lime Pill CTA Right) */}
      <header className="sticky top-0 z-40 border-b border-[#E5E0D5] bg-white/95 backdrop-blur no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-5">
          {/* Left: Mobile Drawer Button + Brand */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t('nav.menu')}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E0D5] bg-[#FBF9F4] text-[#12372A] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#12372A] text-[#CDE649]">
                <Leaf className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <span className="block text-base font-extrabold tracking-tight text-[#12372A] sm:text-lg">
                  {t('brand.name')}
                </span>
                <span className="block text-[11px] font-semibold text-[#1F6B45]">
                  {t('brand.nameBn')}
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Nav Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {desktopLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-2.5 py-2 text-sm font-semibold transition-colors xl:px-3.5 ${
                    isActive
                      ? 'bg-[#E3F1E8] text-[#12372A]'
                      : 'text-[#313A34] hover:bg-[#FBF9F4] hover:text-[#12372A]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Language, Notifications, Cart, Lime Pill CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex min-h-[44px] items-center rounded-full border border-[#CFC9BA] bg-[#FBF9F4] px-3 text-xs font-bold text-[#12372A] hover:bg-[#E3F1E8]"
              aria-label={lang === 'bn' ? 'ভাষা পরিবর্তন করুন' : 'Switch language'}
            >
              {lang === 'en' ? 'বাংলা' : 'EN'}
            </button>

            {user && (
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label={t('nav.notifications')}
                className="relative hidden h-11 w-11 items-center justify-center rounded-full border border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8] sm:flex"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B3261E] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            <Link
              to="/cart"
              aria-label={t('nav.cart')}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1F6B45] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  aria-label={t('nav.viewAccount')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#12372A] bg-[#CDE649] px-3.5 py-2 text-xs font-extrabold text-[#12372A] transition-colors hover:bg-[#bdd838] cursor-pointer sm:px-4"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={displayFullName}
                      className="h-5 w-5 rounded-full border border-[#12372A]/30 object-cover"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="hidden text-[11px] font-bold text-[#12372A]/80 sm:inline">
                    {t('nav.account')}:
                  </span>
                  <span data-no-autolocalize="true" className="max-w-[92px] truncate">
                    {displayFirstName}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white p-2 shadow-xl"
                  >
                    <div className="border-b border-[#F0ECE1] px-3 py-2.5">
                      <p
                        data-no-autolocalize="true"
                        className="truncate text-sm font-extrabold text-[#12372A]"
                      >
                        {displayFullName}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#1F6B45]">
                        {t(`roles.${user.role}`)}
                        {displayDistrict ? ` • ${displayDistrict}` : ''}
                      </p>
                    </div>

                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-[#12372A] hover:bg-[#E3F1E8]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                        <span>{t('nav.dashboard')}</span>
                      </Link>
                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-[#12372A] hover:bg-[#E3F1E8]"
                      >
                        <User className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                        <span>{t('nav.profile')}</span>
                      </Link>
                      <Link
                        to="/community"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-[#12372A] hover:bg-[#E3F1E8]"
                      >
                        <Users className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                        <span>{t('nav.community')}</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setNotifOpen(true);
                        }}
                        className="flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 text-left text-sm font-semibold text-[#12372A] hover:bg-[#E3F1E8] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Bell className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                          <span>{t('nav.notifications')}</span>
                        </span>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-[#B3261E] px-2 py-0.5 text-[10px] font-bold text-white">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    </div>

                    <div className="mt-1 border-t border-[#F0ECE1] pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={async () => {
                          setAccountMenuOpen(false);
                          await signOut();
                          navigate('/');
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-[#B3261E] hover:bg-[#FDECEC] cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        <span>{t('nav.logout')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `inline-flex min-h-[44px] items-center rounded-full border px-3 py-2 text-xs transition-colors sm:px-4 ${
                      isActive
                        ? 'border-[#1F6B45] bg-[#1F6B45] font-extrabold text-white shadow-xs'
                        : 'border-[#CFC9BA] bg-white font-semibold text-[#12372A] hover:bg-[#E3F1E8]'
                    }`
                  }
                >
                  {t('nav.login')}
                </NavLink>
                <NavLink
                  to="/signup"
                  className={({ isActive }) =>
                    `inline-flex min-h-[44px] items-center rounded-full border px-3 py-2 text-xs transition-colors sm:px-5 ${
                      isActive
                        ? 'border-[#1F6B45] bg-[#1F6B45] font-extrabold text-white shadow-xs'
                        : onAuthRoute
                          ? 'border-[#CFC9BA] bg-white font-semibold text-[#12372A] hover:bg-[#E3F1E8]'
                          : 'border-[#12372A] bg-[#CDE649] font-extrabold text-[#12372A] hover:bg-[#bdd838]'
                    }`
                  }
                >
                  {t('nav.signup')}
                </NavLink>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 lg:pb-0">
        {children}
        <AutoLocalize />
      </main>

      {/* Reference-Inspired Dark Forest Green Footer */}
      <footer className="bg-[#12372A] px-4 pb-24 pt-10 text-[#E3F1E8] lg:pb-10 no-print">
        <div className="mx-auto max-w-7xl">
          {/* Top Contact Strip */}
          <div className="grid items-center gap-5 border-b border-white/15 pb-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#CDE649]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-white">{lang === 'bn' ? 'সেবা এলাকা' : 'Service Regions'}</p>
                <p className="mt-0.5 text-[#E3F1E8]/80">
                  {lang === 'bn' ? 'ফরিদপুর, জামালপুর, টাঙ্গাইল ও ঢাকা' : 'Faridpur, Jamalpur, Tangail & Dhaka'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#CDE649]">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-white">{lang === 'bn' ? 'ইমেইল করুন' : 'Email Us'}</p>
                <p className="mt-0.5 text-[#E3F1E8]/80">support@patshathi.bd</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#CDE649]">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-white">{lang === 'bn' ? 'কৃষক হেল্পলাইন' : 'Farmer Helpline'}</p>
                <p className="mt-0.5 text-[#E3F1E8]/80">+880 1700-112233</p>
              </div>
            </div>

            <div className="flex lg:justify-end">
              <Link
                to="/custom-requests"
                className="inline-flex min-h-[44px] items-center rounded-full bg-[#CDE649] px-5 py-2 text-xs font-extrabold text-[#12372A] hover:bg-[#bdd838]"
              >
                {t('nav.customRequests')}
              </Link>
            </div>
          </div>

          {/* Main Footer Columns */}
          <div className="grid gap-8 py-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#12372A]">
                  <Leaf className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-lg font-extrabold text-white">
                  {t('brand.name')} ({t('brand.nameBn')})
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#E3F1E8]/80">
                {t('landing.footerCopy')} {t('landing.footerNote')}
              </p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newsletterEmail.trim()) return;
                  try {
                    await adminService.subscribeNewsletter(newsletterEmail, user?.id);
                    showToast(
                      lang === 'bn'
                        ? 'বাজারদর আপডেটের জন্য সাবস্ক্রিপশন সম্পন্ন হয়েছে!'
                        : 'Subscribed for market price alerts!',
                    );
                    setNewsletterEmail('');
                  } catch {
                    showToast(
                      lang === 'bn'
                        ? 'এই মুহূর্তে সাবস্ক্রিপশন সংরক্ষণ করা যায়নি।'
                        : 'Unable to save subscription right now.',
                      'error',
                    );
                  }
                }}
                className="mt-4 flex overflow-hidden rounded-full bg-white/10 p-1"
              >
                <input
                  type="email"
                  aria-label={lang === 'bn' ? 'বাজার আপডেটের জন্য ইমেইল' : 'Email for market updates'}
                  placeholder={lang === 'bn' ? 'দর আপডেটের ইমেইল' : 'Email for price alerts'}
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent px-3 text-xs text-white placeholder:text-[#E3F1E8]/60 focus:outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[36px] rounded-full bg-[#CDE649] px-4 text-xs font-extrabold text-[#12372A] hover:bg-[#bdd838]"
                >
                  {lang === 'bn' ? 'সাবস্ক্রাইব' : 'Subscribe'}
                </button>
              </form>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">{lang === 'bn' ? 'গুরুত্বপূর্ণ লিংক' : 'Top Links'}</h3>
              <ul className="mt-3 space-y-2 text-xs text-[#E3F1E8]/85">
                <li>
                  <Link to="/" className="hover:text-[#CDE649]">
                    {t('nav.home')}
                  </Link>
                </li>
                <li>
                  <Link to="/quality" className="hover:text-[#CDE649]">
                    {t('nav.quality')}
                  </Link>
                </li>
                <li>
                  <Link to="/guides" className="hover:text-[#CDE649]">
                    {t('nav.guides')}
                  </Link>
                </li>
                <li>
                  <Link to="/insights" className="hover:text-[#CDE649]">
                    {t('nav.insights')}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">{lang === 'bn' ? 'প্ল্যাটফর্ম সেবাসমূহ' : 'Platform Services'}</h3>
              <ul className="mt-3 space-y-2 text-xs text-[#E3F1E8]/85">
                <li>
                  <Link to="/processing" className="hover:text-[#CDE649]">
                    {t('nav.processing')}
                  </Link>
                </li>
                <li>
                  <Link to="/quality/intelligence" className="hover:text-[#CDE649]">
                    {t('nav.qualityIntel')}
                  </Link>
                </li>
                <li>
                  <Link to="/sustainability" className="hover:text-[#CDE649]">
                    {t('nav.sustainability')}
                  </Link>
                </li>
                <li>
                  <Link to="/mill" className="hover:text-[#CDE649]">
                    {t('nav.mill')}
                  </Link>
                </li>
                <li>
                  <Link to="/trading/intelligence" className="hover:text-[#CDE649]">
                    {t('nav.tradingIntel')}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">{lang === 'bn' ? 'অ্যাকাউন্ট ও সহায়তা' : 'Account & Support'}</h3>
              <ul className="mt-3 space-y-2 text-xs text-[#E3F1E8]/85">
                {user ? (
                  <>
                    <li>
                      <Link to="/dashboard" className="hover:text-[#CDE649]">
                        {t('nav.dashboard')}
                      </Link>
                    </li>
                    <li>
                      <Link to="/orders" className="hover:text-[#CDE649]">
                        {t('nav.orders')}
                      </Link>
                    </li>
                    <li>
                      <Link to="/profile" className="hover:text-[#CDE649]">
                        {t('nav.profile')}
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className="hover:text-[#CDE649]">
                        {t('nav.login')}
                      </Link>
                    </li>
                    <li>
                      <Link to="/signup" className="hover:text-[#CDE649]">
                        {t('nav.signup')}
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-5 text-[11px] text-[#E3F1E8]/70">
            <span>
              {lang === 'bn'
                ? '© ২০২৬ পাটসাথী (PatShathi)। সর্বস্বত্ব সংরক্ষিত।'
                : '© 2026 PatShathi (পাটসাথী). All rights reserved.'}
            </span>
            <span>{t('common.platformDisclaimer')}</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[#E5E0D5] bg-white/95 backdrop-blur lg:hidden no-print"
      >
        {[
          { to: '/', label: t('nav.home'), icon: Home },
          { to: '/quality', label: t('nav.qualityShort'), icon: Sparkles },
          { to: '/marketplace', label: t('nav.marketShort'), icon: ShoppingBag },
          { to: '/assistant', label: t('nav.assistantShort'), icon: MessageSquare },
          { to: user ? '/dashboard' : '/login', label: t('nav.account'), icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                  isActive ? 'text-[#1F6B45]' : 'text-[#4A534D]'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Mobile Menu Drawer */}
      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={`${t('brand.name')} (${t('brand.nameBn')})`}
        scrollKey="app-mobile-drawer"
      >
        <div className="flex flex-col gap-1.5">
          {[
            { to: '/', label: t('nav.home') },
            { to: '/quality', label: t('nav.quality') },
            { to: '/quality/intelligence', label: t('nav.qualityIntel') },
            { to: '/processing', label: t('nav.processing') },
            { to: '/sustainability', label: t('nav.sustainability') },
            { to: '/mill', label: t('nav.mill') },
            { to: '/quality/compare', label: t('nav.compare') },
            { to: '/trading', label: t('nav.trading') },
            { to: '/trading/intelligence', label: t('nav.tradingIntel') },
            { to: '/insights', label: t('nav.insights') },
            { to: '/guides', label: t('nav.guides') },
            { to: '/assistant', label: t('nav.assistant') },
            { to: '/marketplace', label: t('nav.marketplace') },
            { to: '/custom-requests', label: t('nav.customRequests') },
            ...(user
              ? [
                  { to: '/dashboard', label: t('nav.dashboard') },
                  { to: '/community', label: t('nav.community') },
                  { to: '/orders', label: t('nav.orders') },
                  { to: '/requests', label: t('nav.requests') },
                  { to: '/profile', label: t('nav.profile') },
                  ...(user.role === 'grader' ? [{ to: '/expert', label: t('nav.expert') }] : []),
                  ...(user.sellerStatus === 'approved'
                    ? [{ to: '/seller', label: t('nav.seller') }]
                    : [{ to: '/seller/apply', label: t('nav.sellerApply') }]),
                  ...(user.role === 'admin' ? [{ to: '/admin', label: t('nav.admin') }] : []),
                ]
              : [
                  { to: '/login', label: t('nav.login') },
                  { to: '/signup', label: t('nav.signup') },
                ]),
          ].map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#1F6B45] text-white shadow-xs'
                    : 'text-[#12372A] hover:bg-[#E3F1E8]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}

          {user && (
            <Button
              variant="ghost"
              className="mt-4"
              onClick={async () => {
                setMobileMenuOpen(false);
                await signOut();
                navigate('/');
              }}
            >
              {t('nav.logout')}
            </Button>
          )}
        </div>
      </Drawer>

      {/* Notifications Modal */}
      <Modal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={t('nav.notifications')}
      >
        <div className="space-y-3">
          {notifications.length > 0 && (
            <div className="flex justify-end">
              <Button variant="ghost" onClick={() => void handleMarkAllRead()}>
                {t('common.markAllRead')}
              </Button>
            </div>
          )}
          {notifications.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#555F59]">
              {t('common.noNotifications')}
            </p>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 ${
                  item.read
                    ? 'border-[#E5E0D5] bg-white'
                    : 'border-[#1F6B45]/40 bg-[#E3F1E8]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[#12372A]">
                    {lang === 'bn' && item.titleBn ? item.titleBn : item.title}
                  </p>
                  <span className="text-xs text-[#555F59]">
                    {formatDate(item.createdAt, lang)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#313A34]">
                  {lang === 'bn' && item.messageBn ? item.messageBn : item.message}
                </p>
                {item.link && (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminService.markNotificationRead(item.id);
                      await queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
                      setNotifOpen(false);
                      navigate(item.link!);
                    }}
                    className="mt-2 text-xs font-bold text-[#1F6B45] hover:underline"
                  >
                    {t('common.viewDetails')} →
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
