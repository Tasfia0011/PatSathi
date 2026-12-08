import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MapPin, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { tradingService } from '../../services/tradingService';
import { adminService } from '../../services/adminService';
import { intelligenceService } from '../../services/intelligenceService';
import { formatCurrencyBdt } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormFields';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { ErrorState, Skeleton } from '../../components/ui/DataStates';
import { useToast } from '../../components/ui/Toast';

export function BatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: batch, isLoading, isError } = useQuery({
    queryKey: ['batch', id],
    queryFn: () => tradingService.getBatch(id!),
    enabled: Boolean(id),
  });

  const { data: marketPrices = [] } = useQuery({
    queryKey: ['batch-market-prices'],
    queryFn: () => adminService.listPrices(),
  });

  const [requestedQuantity, setRequestedQuantity] = useState('10');
  const [offeredPriceBdt, setOfferedPriceBdt] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [sending, setSending] = useState(false);

  if (!user) return null;

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batch) return;
    setSending(true);
    try {
      await tradingService.sendRequest(batch.id, user, {
        requestedQuantity: Number(requestedQuantity),
        offeredPriceBdt: Number(offeredPriceBdt || batch.expectedPriceBdt),
        deliveryNote,
      });
      await queryClient.invalidateQueries({ queryKey: ['trade-requests'] });
      showToast('Purchase request sent to farmer!');
      navigate('/requests');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link to="/trading" className="text-sm font-semibold text-[#1F6B45] hover:underline">
        ← {t('trading.title')}
      </Link>

      {isLoading ? (
        <div className="mt-4">
          <Skeleton rows={3} />
        </div>
      ) : isError || !batch ? (
        <div className="mt-4">
          <ErrorState title="Batch not found" />
        </div>
      ) : (
        <div className="mt-4 grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="card-surface space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#555F59]">{batch.batchCode}</span>
                <StatusBadge status={batch.status} />
              </div>

              <h1 className="text-2xl font-extrabold text-[#12372A]">
                {batch.variety} — {batch.quantity} {batch.unit}
              </h1>

              {batch.photos[0] && (
                <img
                  src={batch.photos[0]}
                  alt={batch.batchCode}
                  className="h-56 w-full rounded-xl object-cover"
                />
              )}

              <div className="flex flex-wrap items-center gap-3 text-sm text-[#434A45]">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <MapPin className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                  {batch.district}
                </span>
                <span>•</span>
                <span>Farmer: {batch.farmerName}</span>
              </div>

              <p className="rounded-xl bg-[#FBF9F4] p-3.5 text-sm text-[#313A34]">
                {batch.harvestInfo}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0ECE1] pt-3">
                <div>
                  <p className="text-xs text-[#555F59]">Expected price</p>
                  <p className="text-xl font-extrabold text-[#1F6B45]">
                    {formatCurrencyBdt(batch.expectedPriceBdt, lang)} / {batch.unit}
                  </p>
                </div>

                {batch.passportSampleId && (
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-2">
                      {batch.gradeLabel && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#E3F1E8] px-3 py-1 text-xs font-bold text-[#12372A]">
                          <ShieldCheck className="h-4 w-4 text-[#1F6B45]" />
                          {batch.gradeLabel}
                        </span>
                      )}
                      {batch.gradeSource !== 'Unavailable' && (
                        <DataLabel type={batch.gradeSource} />
                      )}
                    </div>
                    <Link
                      to={`/quality/${batch.passportSampleId}`}
                      className="text-xs font-bold text-[#1F6B45] hover:underline"
                    >
                      Inspect passport ({batch.passportCode}) →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            {batch.farmerId === user.id ? (
              <div className="card-surface p-5">
                <h2 className="text-lg font-extrabold text-[#12372A]">Your listing</h2>
                <p className="mt-2 text-sm text-[#434A45]">
                  Manage incoming buyer requests for this batch from your Trade Requests page.
                </p>
                <Link to="/requests" className="mt-4 inline-block">
                  <Button>{t('nav.requests')}</Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleRequest} className="card-surface space-y-4 p-5">
                <h2 className="text-lg font-extrabold text-[#12372A]">
                  {t('trading.sendRequest')}
                </h2>
                <p className="text-xs text-[#555F59]">{t('trading.phoneHidden')}</p>

                {(() => {
                  const neg = intelligenceService.getNegotiationRange(
                    batch.expectedPriceBdt,
                    batch.district,
                    batch.variety,
                    marketPrices,
                  );
                  return (
                    <div className="rounded-xl border border-[#C8962E]/40 bg-[#F6EBD3]/60 p-3 text-xs">
                      <span className="font-bold text-[#8A5300]">
                        Indicative Negotiation Range:
                      </span>{' '}
                      <strong className="text-[#12372A]">
                        {formatCurrencyBdt(neg.suggestedMinBdt, lang)} –{' '}
                        {formatCurrencyBdt(neg.suggestedMaxBdt, lang)}
                      </strong>{' '}
                      (Regional avg: {formatCurrencyBdt(neg.regionalAvgBdt, lang)})
                    </div>
                  );
                })()}

                <Input
                  label={`${t('trading.requestedQty')} (${batch.unit})`}
                  type="number"
                  required
                  min={1}
                  max={batch.quantity}
                  value={requestedQuantity}
                  onChange={(e) => setRequestedQuantity(e.target.value)}
                />
                <Input
                  label={t('trading.offeredPrice')}
                  type="number"
                  required
                  min={1}
                  placeholder={String(batch.expectedPriceBdt)}
                  value={offeredPriceBdt}
                  onChange={(e) => setOfferedPriceBdt(e.target.value)}
                />
                <Textarea
                  label={t('trading.deliveryNote')}
                  required
                  placeholder="Pickup location, weighing arrangement, timeframe..."
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                />

                <Button type="submit" loading={sending} className="w-full">
                  {t('trading.sendRequest')}
                </Button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
