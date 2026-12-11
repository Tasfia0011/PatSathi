import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './app/AuthContext';
import { RequireAuth, RequireRole } from './app/RouteGuards';
import { ToastProvider } from './components/ui/Toast';
import { AppLayout } from './components/layout/AppLayout';
import { NotFoundPage } from './components/NotFoundPage';

import { LandingPage } from './features/landing/LandingPage';
import { LoginPage } from './features/auth/LoginPage';
import { SignupPage } from './features/auth/SignupPage';
import { AuthCallbackPage } from './features/auth/AuthCallbackPage';
import { DashboardPage } from './features/auth/DashboardPage';
import { ProfilePage } from './features/auth/ProfilePage';

import { QualityListPage } from './features/quality/QualityListPage';
import { NewSampleWizardPage } from './features/quality/NewSampleWizardPage';
import { QualityReportPage } from './features/quality/QualityReportPage';
import { CompareBatchesPage } from './features/quality/CompareBatchesPage';
import { QualityIntelligencePage } from './features/quality/QualityIntelligencePage';
import { SensorsPage } from './features/quality/SensorsPage';
import { ProcessingIntelligencePage } from './features/processing/ProcessingIntelligencePage';
import { SustainabilityPage } from './features/sustainability/SustainabilityPage';
import { MillToolsPage } from './features/mill/MillToolsPage';
import { TradingIntelligencePage } from './features/trading/TradingIntelligencePage';

import { ExpertQueuePage } from './features/expert/ExpertQueuePage';
import { ExpertReviewPage } from './features/expert/ExpertReviewPage';

import { AssistantPage } from './features/assistant/AssistantPage';
import { GuidesPage } from './features/assistant/GuidesPage';

import { MarketplacePage } from './features/market/MarketplacePage';
import { ProductDetailPage } from './features/market/ProductDetailPage';
import { CustomRequestsPage } from './features/market/CustomRequestsPage';
import { CartPage } from './features/cart/CartPage';
import { CheckoutPage } from './features/cart/CheckoutPage';
import { OrdersPage } from './features/cart/OrdersPage';

import { SellerApplyPage } from './features/seller/SellerApplyPage';
import { SellerDashboardPage } from './features/seller/SellerDashboardPage';
import { SellerProductsPage } from './features/seller/SellerProductsPage';
import { SellerOrdersPage } from './features/seller/SellerOrdersPage';

import { TradingListPage } from './features/trading/TradingListPage';
import { PublishBatchPage } from './features/trading/PublishBatchPage';
import { BatchDetailPage } from './features/trading/BatchDetailPage';
import { TradeRequestsPage } from './features/trading/TradeRequestsPage';

import { MarketInsightsPage } from './features/insights/MarketInsightsPage';
import { CommunityPage } from './features/community/CommunityPage';

import {
  AdminCommunityPage,
  AdminComplaintsPage,
  AdminGuidesPage,
  AdminOverviewPage,
  AdminPricesPage,
  AdminProductsPage,
  AdminSellersPage,
  AdminUsersPage,
} from './features/admin/AdminPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
    },
  },
});

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, search]);
  return null;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <ScrollToTop />
            <AppLayout>
              <Routes>
                {/* Public */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />
                <Route path="/guides" element={<GuidesPage />} />
                <Route path="/marketplace" element={<MarketplacePage />} />
                <Route path="/marketplace/:id" element={<ProductDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/trading" element={<TradingListPage />} />
                <Route path="/trading/intelligence" element={<TradingIntelligencePage />} />
                <Route path="/processing" element={<ProcessingIntelligencePage />} />
                <Route path="/sustainability" element={<SustainabilityPage />} />
                <Route path="/mill" element={<MillToolsPage />} />
                <Route path="/insights" element={<MarketInsightsPage />} />

                {/* Signed in */}
                <Route
                  path="/dashboard"
                  element={
                    <RequireAuth>
                      <DashboardPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/community"
                  element={
                    <RequireAuth>
                      <CommunityPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <RequireAuth>
                      <ProfilePage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/assistant"
                  element={
                    <RequireAuth>
                      <AssistantPage />
                    </RequireAuth>
                  }
                />

                {/* Quality */}
                <Route
                  path="/quality"
                  element={
                    <RequireRole roles={['farmer', 'trader', 'grader', 'admin']}>
                      <QualityListPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/quality/new"
                  element={
                    <RequireRole roles={['farmer', 'trader', 'admin']}>
                      <NewSampleWizardPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/quality/compare"
                  element={
                    <RequireAuth>
                      <CompareBatchesPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/quality/intelligence"
                  element={
                    <RequireAuth>
                      <QualityIntelligencePage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/quality/:id"
                  element={
                    <RequireAuth>
                      <QualityReportPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/sensors"
                  element={
                    <RequireRole roles={['farmer', 'admin']}>
                      <SensorsPage />
                    </RequireRole>
                  }
                />

                {/* Expert Grader */}
                <Route
                  path="/expert"
                  element={
                    <RequireRole roles={['grader', 'admin']}>
                      <ExpertQueuePage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/expert/:id"
                  element={
                    <RequireRole roles={['grader', 'admin']}>
                      <ExpertReviewPage />
                    </RequireRole>
                  }
                />

                {/* Buyer / Checkout / Orders */}
                <Route
                  path="/checkout"
                  element={
                    <RequireRole roles={['buyer', 'farmer', 'trader', 'admin']}>
                      <CheckoutPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <RequireRole roles={['buyer', 'farmer', 'trader', 'admin']}>
                      <OrdersPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/custom-requests"
                  element={
                    <RequireAuth>
                      <CustomRequestsPage />
                    </RequireAuth>
                  }
                />

                {/* Seller */}
                <Route
                  path="/seller/apply"
                  element={
                    <RequireAuth>
                      <SellerApplyPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/seller"
                  element={
                    <RequireRole requireApprovedSeller>
                      <SellerDashboardPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/seller/products"
                  element={
                    <RequireRole requireApprovedSeller>
                      <SellerProductsPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/seller/orders"
                  element={
                    <RequireRole requireApprovedSeller>
                      <SellerOrdersPage />
                    </RequireRole>
                  }
                />

                {/* Raw-Jute Trading */}
                <Route
                  path="/trading/new"
                  element={
                    <RequireRole roles={['farmer', 'admin']}>
                      <PublishBatchPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/trading/:id"
                  element={
                    <RequireAuth>
                      <BatchDetailPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/requests"
                  element={
                    <RequireRole roles={['farmer', 'buyer', 'trader', 'admin']}>
                      <TradeRequestsPage />
                    </RequireRole>
                  }
                />

                {/* Admin */}
                <Route
                  path="/admin"
                  element={
                    <RequireRole roles={['admin']}>
                      <AdminOverviewPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <RequireRole roles={['admin']}>
                      <AdminUsersPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/sellers"
                  element={
                    <RequireRole roles={['admin']}>
                      <AdminSellersPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/products"
                  element={
                    <RequireRole roles={['admin']}>
                      <AdminProductsPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/complaints"
                  element={
                    <RequireRole roles={['admin']}>
                      <AdminComplaintsPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/community"
                  element={
                    <RequireRole roles={['admin']}>
                      <AdminCommunityPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/guides"
                  element={
                    <RequireRole roles={['admin']}>
                      <AdminGuidesPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/prices"
                  element={
                    <RequireRole roles={['admin']}>
                      <AdminPricesPage />
                    </RequireRole>
                  }
                />

                {/* 404 */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </AppLayout>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
