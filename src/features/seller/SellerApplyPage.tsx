import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { sellerService } from '../../services/marketService';
import { JUTE_DISTRICTS } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { Skeleton } from '../../components/ui/DataStates';
import { useToast } from '../../components/ui/Toast';
import type { ProductCategory } from '../../types';

export function SellerApplyPage() {
  const { user, refreshProfile } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: existingApp, isLoading } = useQuery({
    queryKey: ['seller-app', user?.id],
    queryFn: () => (user ? sellerService.getMyApplication(user.id) : Promise.resolve(null)),
    enabled: Boolean(user),
  });

  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState(user?.name ?? '');
  const [description, setDescription] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone ?? '');
  const [location, setLocation] = useState(user?.district ?? 'Tangail');
  const [primaryCategory, setPrimaryCategory] = useState<ProductCategory>('Fashion');
  const [submitting, setSubmitting] = useState(false);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await sellerService.apply(user, {
        shopName,
        ownerName,
        description,
        contactPhone,
        location,
        primaryCategory,
      });
      await refreshProfile();
      await queryClient.invalidateQueries({ queryKey: ['seller-app', user.id] });
      showToast('Seller application submitted for admin review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title={t('seller.applyTitle')} subtitle={t('seller.applySubtitle')}>
      {isLoading ? (
        <Skeleton rows={2} />
      ) : user.sellerStatus === 'approved' || existingApp?.status === 'approved' ? (
        <div className="card-surface max-w-xl p-6">
          <div className="flex items-center gap-3 text-[#1F6B45]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            <h2 className="text-xl font-extrabold text-[#12372A]">Your seller account is approved!</h2>
          </div>
          <p className="mt-2 text-sm text-[#434A45]">
            Shop: <strong>{existingApp?.shopName}</strong>. You can now add products and manage orders.
          </p>
          <Link to="/seller" className="mt-4 inline-block">
            <Button>Go to Seller Hub</Button>
          </Link>
        </div>
      ) : existingApp?.status === 'pending' ? (
        <div className="card-surface max-w-xl bg-[#F6EBD3]/55 p-6">
          <div className="flex items-center gap-3 text-[#8A5300]">
            <Clock className="h-7 w-7" aria-hidden="true" />
            <h2 className="text-xl font-extrabold text-[#12372A]">{t('seller.pendingTitle')}</h2>
          </div>
          <p className="mt-2 text-sm text-[#313A34]">{t('seller.pendingDesc')}</p>
          <div className="mt-4 rounded-xl bg-white p-4 text-sm">
            <p>
              <strong>Shop:</strong> {existingApp.shopName}
            </p>
            <p>
              <strong>Location:</strong> {existingApp.location} • {existingApp.primaryCategory}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card-surface max-w-2xl space-y-4 p-6">
          {existingApp?.status === 'rejected' && (
            <div className="rounded-xl bg-[#FDECEC] p-3 text-sm text-[#B3261E]">
              <strong>{t('seller.rejectedTitle')}:</strong> {existingApp.adminNote ?? 'Please revise your details.'}
            </div>
          )}

          <Input
            label={t('seller.shopName')}
            required
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
          />
          <Input
            label={t('seller.ownerName')}
            required
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
          />
          <Textarea
            label={t('seller.description')}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('seller.contactPhone')}
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
            <Select
              label={t('seller.location')}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              {JUTE_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>

          <Select
            label={t('seller.primaryCategory')}
            value={primaryCategory}
            onChange={(e) => setPrimaryCategory(e.target.value as ProductCategory)}
          >
            <option value="Fashion">Fashion</option>
            <option value="Home Décor">Home Décor</option>
            <option value="Furniture">Furniture</option>
            <option value="Packaging">Packaging</option>
            <option value="Lifestyle">Lifestyle</option>
            <option value="Innovative">Innovative</option>
          </Select>

          <Button type="submit" loading={submitting}>
            {t('common.submit')}
          </Button>
        </form>
      )}
    </DashboardLayout>
  );
}
