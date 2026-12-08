import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { adminService } from '../../services/adminService';
import { productsService } from '../../services/marketService';
import { JUTE_DISTRICTS, formatCurrencyBdt } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { EmptyState, Skeleton } from '../../components/ui/DataStates';
import { useToast } from '../../components/ui/Toast';
import type { JuteVariety, UserProfile, UserRole } from '../../types';

function AdminNavTabs({ active }: { active: string }) {
  const { t } = useTranslation();
  const tabs = [
    { key: 'overview', to: '/admin', label: 'Overview' },
    { key: 'users', to: '/admin/users', label: t('admin.users') },
    { key: 'sellers', to: '/admin/sellers', label: t('admin.sellers') },
    { key: 'products', to: '/admin/products', label: t('admin.products') },
    { key: 'complaints', to: '/admin/complaints', label: t('admin.complaints') },
    { key: 'guides', to: '/admin/guides', label: t('admin.guides') },
    { key: 'prices', to: '/admin/prices', label: t('admin.prices') },
  ];

  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          to={tab.to}
          className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
            active === tab.key
              ? 'border-[#1F6B45] bg-[#1F6B45] text-white'
              : 'border-[#CFC9BA] bg-white text-[#12372A] hover:bg-[#E3F1E8]'
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

export function AdminOverviewPage() {
  const { t } = useTranslation();
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => adminService.getStats(),
  });

  return (
    <DashboardLayout title={t('admin.title')}>
      <AdminNavTabs active="overview" />
      {isLoading || !stats ? (
        <Skeleton rows={2} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-surface p-5">
            <p className="text-xs text-[#555F59]">Total Users</p>
            <p className="mt-1 text-3xl font-extrabold text-[#12372A]">{stats.usersCount}</p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs text-[#555F59]">Pending Sellers</p>
            <p className="mt-1 text-3xl font-extrabold text-[#8A5300]">{stats.pendingSellers}</p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs text-[#555F59]">Pending Quality Reviews</p>
            <p className="mt-1 text-3xl font-extrabold text-[#12372A]">{stats.pendingReviews}</p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs text-[#555F59]">Orders / Open Complaints</p>
            <p className="mt-1 text-3xl font-extrabold text-[#1F6B45]">
              {stats.ordersCount} / {stats.openComplaints}
            </p>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [confirmSuspend, setConfirmSuspend] = useState<UserProfile | null>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminService.listUsers(),
  });

  const changeRole = async (userId: string, role: UserRole) => {
    await adminService.setRole(userId, role);
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    showToast(`Role updated to ${role}`);
  };

  return (
    <DashboardLayout title={t('admin.users')}>
      <AdminNavTabs active="users" />
      {isLoading ? (
        <Skeleton rows={3} />
      ) : (
        <ResponsiveTable<UserProfile>
          data={users}
          rowKey={(u) => u.id}
          columns={[
            {
              key: 'name',
              header: 'Name',
              render: (u) => (
                <div>
                  <strong className="text-[#12372A]">{u.name}</strong>
                  <p className="text-xs text-[#555F59]">{u.email}</p>
                </div>
              ),
            },
            {
              key: 'role',
              header: 'Role',
              render: (u) => (
                <select
                  aria-label={`Role for ${u.name}`}
                  value={u.role}
                  disabled={u.id === currentUser?.id}
                  onChange={(e) => void changeRole(u.id, e.target.value as UserRole)}
                  className="min-h-[40px] rounded-lg border border-[#CFC9BA] bg-white px-2 text-sm"
                >
                  <option value="farmer">farmer</option>
                  <option value="buyer">buyer</option>
                  <option value="trader">trader</option>
                  <option value="grader">grader</option>
                  <option value="admin">admin</option>
                </select>
              ),
            },
            {
              key: 'seller',
              header: 'Seller',
              render: (u) => <StatusBadge status={u.sellerStatus} label={u.sellerStatus} />,
            },
            {
              key: 'status',
              header: 'Account',
              render: (u) =>
                u.suspended ? (
                  <StatusBadge status="rejected" label="Suspended" />
                ) : (
                  <StatusBadge status="active" label="Active" />
                ),
            },
            {
              key: 'actions',
              header: 'Actions',
              render: (u) =>
                u.id !== currentUser?.id && (
                  <Button
                    variant={u.suspended ? 'secondary' : 'danger'}
                    onClick={() => setConfirmSuspend(u)}
                  >
                    {u.suspended ? t('admin.unsuspend') : t('admin.suspend')}
                  </Button>
                ),
            },
          ]}
        />
      )}

      <Modal
        open={Boolean(confirmSuspend)}
        onClose={() => setConfirmSuspend(null)}
        title="Confirm account action"
      >
        <p className="text-sm text-[#313A34]">
          {confirmSuspend?.suspended ? 'Restore' : 'Suspend'} account for{' '}
          <strong>{confirmSuspend?.name}</strong>?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmSuspend(null)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (!confirmSuspend) return;
              await adminService.toggleSuspend(confirmSuspend.id);
              setConfirmSuspend(null);
              await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
              showToast('User status updated');
            }}
          >
            {t('common.confirm')}
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}

export function AdminSellersPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: apps = [], isLoading } = useQuery({
    queryKey: ['admin-seller-apps'],
    queryFn: () => adminService.listSellerApplications(),
  });

  const handleReview = async (id: string, decision: 'approved' | 'rejected') => {
    await adminService.reviewSeller(id, decision);
    await queryClient.invalidateQueries({ queryKey: ['admin-seller-apps'] });
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    showToast(`Seller application ${decision}`);
  };

  return (
    <DashboardLayout title={t('admin.sellers')}>
      <AdminNavTabs active="sellers" />
      {isLoading ? (
        <Skeleton rows={2} />
      ) : apps.length === 0 ? (
        <EmptyState title="No seller applications" />
      ) : (
        <div className="space-y-4">
          {apps.map((app) => (
            <div key={app.id} className="card-surface space-y-2 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#12372A]">{app.shopName}</h2>
                  <p className="text-xs text-[#555F59]">
                    Owner: {app.ownerName} • {app.location} • {app.contactPhone} •{' '}
                    {app.primaryCategory}
                  </p>
                </div>
                <StatusBadge status={app.status} />
              </div>
              <p className="text-sm text-[#313A34]">{app.description}</p>
              {app.status === 'pending' && (
                <div className="flex gap-2 pt-2">
                  <Button onClick={() => void handleReview(app.id, 'approved')}>
                    {t('admin.approve')}
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => void handleReview(app.id, 'rejected')}
                  >
                    {t('admin.reject')}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function AdminProductsPage() {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => productsService.list({ includeUnapproved: true }),
  });

  const moderate = async (
    id: string,
    updates: { moderationStatus?: 'approved' | 'flagged'; featured?: boolean },
  ) => {
    await adminService.moderateProduct(id, updates);
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    showToast('Product moderation updated');
  };

  return (
    <DashboardLayout title={t('admin.products')}>
      <AdminNavTabs active="products" />
      {isLoading ? (
        <Skeleton rows={3} />
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <div
              key={p.id}
              className="card-surface flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-[#12372A]">{p.name}</strong>
                  <StatusBadge
                    status={p.moderationStatus === 'approved' ? 'approved' : 'rejected'}
                    label={p.moderationStatus}
                  />
                  {p.featured && <DataLabel type="Verified" />}
                </div>
                <p className="text-xs text-[#555F59]">
                  {p.shopName} • {p.category} • {formatCurrencyBdt(p.priceBdt, lang)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => void moderate(p.id, { featured: !p.featured })}
                >
                  {p.featured ? 'Unfeature' : 'Feature'}
                </Button>
                {p.moderationStatus === 'approved' ? (
                  <Button
                    variant="danger"
                    onClick={() => void moderate(p.id, { moderationStatus: 'flagged' })}
                  >
                    {t('admin.flag')}
                  </Button>
                ) : (
                  <Button
                    onClick={() => void moderate(p.id, { moderationStatus: 'approved' })}
                  >
                    {t('admin.approve')}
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

export function AdminComplaintsPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['admin-complaints'],
    queryFn: () => adminService.listComplaints(),
  });

  return (
    <DashboardLayout title={t('admin.complaints')}>
      <AdminNavTabs active="complaints" />
      {isLoading ? (
        <Skeleton rows={2} />
      ) : complaints.length === 0 ? (
        <EmptyState title="No complaints reported" />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c.id} className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-bold text-[#12372A]">
                  {c.targetType}: {c.targetId}
                </p>
                <p className="text-sm text-[#313A34]">{c.reason}</p>
                <p className="text-xs text-[#555F59]">Reporter: {c.reporterName}</p>
              </div>
              {c.status === 'open' ? (
                <div className="flex gap-2">
                  <Button
                    onClick={async () => {
                      await adminService.resolveComplaint(c.id, 'resolved');
                      await queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
                      showToast('Complaint resolved');
                    }}
                  >
                    Resolve
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      await adminService.resolveComplaint(c.id, 'dismissed');
                      await queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
                      showToast('Complaint dismissed');
                    }}
                  >
                    Dismiss
                  </Button>
                </div>
              ) : (
                <StatusBadge status="approved" label={c.status} />
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function AdminGuidesPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: guides = [] } = useQuery({
    queryKey: ['guides'],
    queryFn: () => adminService.listGuides(),
  });

  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [topic, setTopic] = useState<'retting' | 'drying' | 'storage' | 'grading'>('retting');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminService.addGuide({
      topic,
      titleEn,
      titleBn: titleBn || titleEn,
      summaryEn,
      summaryBn: summaryEn,
      stepsEn: [summaryEn],
      stepsBn: [summaryEn],
      verifiedBy: 'PatShathi Editorial Admin',
    });
    setTitleEn('');
    setTitleBn('');
    setSummaryEn('');
    await queryClient.invalidateQueries({ queryKey: ['guides'] });
    showToast('Guide added');
  };

  return (
    <DashboardLayout title={t('admin.guides')}>
      <AdminNavTabs active="guides" />
      <form onSubmit={handleAdd} className="card-surface mb-6 grid gap-3 p-5 sm:grid-cols-2">
        <Select
          label="Topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value as typeof topic)}
        >
          <option value="retting">Retting</option>
          <option value="drying">Drying</option>
          <option value="storage">Storage</option>
          <option value="grading">Grading</option>
        </Select>
        <Input
          label="Title (English)"
          required
          value={titleEn}
          onChange={(e) => setTitleEn(e.target.value)}
        />
        <Input
          label="Title (Bangla)"
          value={titleBn}
          onChange={(e) => setTitleBn(e.target.value)}
        />
        <Input
          label="Summary / guidance step"
          required
          value={summaryEn}
          onChange={(e) => setSummaryEn(e.target.value)}
        />
        <div className="sm:col-span-2">
          <Button type="submit">Add guide</Button>
        </div>
      </form>

      <div className="space-y-3">
        {guides.map((g) => (
          <div key={g.id} className="card-surface flex items-center justify-between gap-3 p-4">
            <div>
              <strong className="text-[#12372A]">{g.titleEn}</strong>
              <p className="text-xs text-[#555F59]">
                {g.topic} • {g.verifiedBy}
              </p>
            </div>
            <Button
              variant="danger"
              onClick={async () => {
                await adminService.deleteGuide(g.id);
                await queryClient.invalidateQueries({ queryKey: ['guides'] });
                showToast('Guide deleted');
              }}
            >
              {t('common.delete')}
            </Button>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

export function AdminPricesPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: prices = [] } = useQuery({
    queryKey: ['market-prices'],
    queryFn: () => adminService.listPrices(),
  });

  const [district, setDistrict] = useState('Faridpur');
  const [variety, setVariety] = useState<JuteVariety>('Tossa');
  const [grade, setGrade] = useState('BTA');
  const [pricePerMaundBdt, setPricePerMaundBdt] = useState('3350');
  const [source, setSource] = useState('District Market Officer Log');
  const [label, setLabel] = useState<'Verified' | 'Indicative'>('Verified');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminService.addPrice({
      district,
      variety,
      grade,
      pricePerMaundBdt: Number(pricePerMaundBdt),
      unit: 'BDT / Maund (40 kg)',
      source,
      date: new Date().toISOString().slice(0, 10),
      label,
    });
    await queryClient.invalidateQueries({ queryKey: ['market-prices'] });
    showToast('Price record added');
  };

  return (
    <DashboardLayout title={t('admin.prices')}>
      <AdminNavTabs active="prices" />
      <form onSubmit={handleAdd} className="card-surface mb-6 grid gap-3 p-5 sm:grid-cols-3">
        <Select label="District" value={district} onChange={(e) => setDistrict(e.target.value)}>
          {JUTE_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
        <Select
          label="Variety"
          value={variety}
          onChange={(e) => setVariety(e.target.value as JuteVariety)}
        >
          <option value="Tossa">Tossa</option>
          <option value="White/Deshi">White/Deshi</option>
        </Select>
        <Input label="Grade" required value={grade} onChange={(e) => setGrade(e.target.value)} />
        <Input
          label="Price (BDT / Maund)"
          type="number"
          required
          value={pricePerMaundBdt}
          onChange={(e) => setPricePerMaundBdt(e.target.value)}
        />
        <Input label="Source" required value={source} onChange={(e) => setSource(e.target.value)} />
        <Select
          label="Verification label"
          value={label}
          onChange={(e) => setLabel(e.target.value as typeof label)}
        >
          <option value="Verified">Verified</option>
          <option value="Indicative">Indicative</option>
        </Select>
        <div className="sm:col-span-3">
          <Button type="submit">Publish price record</Button>
        </div>
      </form>

      <div className="space-y-2">
        {prices.map((p) => (
          <div key={p.id} className="card-surface flex items-center justify-between gap-2 p-3.5 text-sm">
            <span>
              <strong>{p.district}</strong> • {p.variety} ({p.grade}) — BDT {p.pricePerMaundBdt}
            </span>
            <DataLabel type={p.label} />
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
