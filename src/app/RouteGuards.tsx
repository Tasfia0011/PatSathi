import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthContext';
import type { UserRole } from '../types';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/DataStates';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Skeleton rows={3} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return <>{children}</>;
}

export function RequireRole({
  roles,
  requireApprovedSeller = false,
  children,
}: {
  roles?: UserRole[];
  requireApprovedSeller?: boolean;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Skeleton rows={3} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  const roleOk = !roles || roles.includes(user.role);
  const sellerOk = !requireApprovedSeller || user.sellerStatus === 'approved' || user.role === 'admin';

  if (!roleOk || !sellerOk) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="card-surface flex flex-col items-center p-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FDECEC] text-[#B3261E]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[#12372A]">Access restricted</h1>
          <p className="mt-2 text-sm text-[#434A45]">
            {requireApprovedSeller && user.sellerStatus !== 'approved'
              ? 'This area is reserved for approved PatShathi sellers.'
              : 'Your current account role does not have permission to open this screen.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {requireApprovedSeller && user.sellerStatus !== 'approved' && (
              <a href="/seller/apply">
                <Button>Apply as Seller</Button>
              </a>
            )}
            <a href="/dashboard">
              <Button variant="ghost">Back to Dashboard</Button>
            </a>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
