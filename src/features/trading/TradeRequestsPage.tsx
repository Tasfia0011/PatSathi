import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { tradingService } from '../../services/tradingService';
import { formatCurrencyBdt, formatDate } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataStates';
import { useToast } from '../../components/ui/Toast';
import type { BatchPurchaseRequest } from '../../types';

export function TradeRequestsPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const [counterTarget, setCounterTarget] = useState<BatchPurchaseRequest | null>(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [counterNote, setCounterNote] = useState('');

  const { data: requests = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['trade-requests', user?.id],
    queryFn: () => (user ? tradingService.listRequests(user) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  if (!user) return null;

  const handleRespond = async (
    reqId: string,
    decision: 'accepted' | 'rejected' | 'countered',
    options?: { counterPriceBdt?: number; note?: string },
  ) => {
    await tradingService.respond(reqId, user, decision, options);
    await queryClient.invalidateQueries({ queryKey: ['trade-requests', user.id] });
    await queryClient.invalidateQueries({ queryKey: ['batches'] });
    showToast(`Request marked as ${decision}`);
  };

  return (
    <DashboardLayout title={t('trading.requestsTitle')}>
      {isLoading ? (
        <Skeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No raw-jute trade requests yet"
          action={
            <Link to="/trading">
              <Button>{t('trading.title')}</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const isFarmer = req.farmerId === user.id;
            return (
              <div key={req.id} className="card-surface space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0ECE1] pb-3">
                  <div>
                    <Link
                      to={`/trading/${req.batchId}`}
                      className="text-base font-extrabold text-[#12372A] hover:underline"
                    >
                      {req.batchCode}
                    </Link>
                    <p className="text-xs text-[#555F59]">
                      {isFarmer ? `From: ${req.buyerName}` : `Farmer: ${req.farmerName}`} •{' '}
                      {formatDate(req.createdAt, lang)}
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <span className="text-xs text-[#555F59]">Requested quantity</span>
                    <p className="font-bold text-[#12372A]">
                      {req.requestedQuantity} {req.unit}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-[#555F59]">Offered price</span>
                    <p className="font-bold text-[#1F6B45]">
                      {formatCurrencyBdt(req.offeredPriceBdt, lang)} / {req.unit}
                    </p>
                  </div>
                  {req.counterPriceBdt && (
                    <div>
                      <span className="text-xs text-[#555F59]">Counter price</span>
                      <p className="font-bold text-[#8A5300]">
                        {formatCurrencyBdt(req.counterPriceBdt, lang)} / {req.unit}
                      </p>
                    </div>
                  )}
                </div>

                <p className="rounded-xl bg-[#FBF9F4] p-3 text-sm text-[#313A34]">
                  {req.deliveryNote}
                </p>

                {req.farmerResponseNote && (
                  <p className="text-xs text-[#434A45]">
                    <strong>Farmer note:</strong> {req.farmerResponseNote}
                  </p>
                )}

                {req.status === 'accepted' ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#E3F1E8] px-3.5 py-2.5 text-sm font-semibold text-[#12372A]">
                    <Phone className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                    <span>
                      {t('trading.phoneRevealed')}:{' '}
                      <strong>{isFarmer ? req.buyerPhone : req.farmerPhone}</strong>
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-[#555F59]">{t('trading.phoneHidden')}</p>
                )}

                {isFarmer && (req.status === 'pending' || req.status === 'countered') && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button onClick={() => void handleRespond(req.id, 'accepted')}>
                      {t('trading.accept')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setCounterTarget(req);
                        setCounterPrice(String(req.offeredPriceBdt + 100));
                        setCounterNote('');
                      }}
                    >
                      {t('trading.counter')}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => void handleRespond(req.id, 'rejected')}
                    >
                      {t('trading.reject')}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(counterTarget)}
        onClose={() => setCounterTarget(null)}
        title={t('trading.counter')}
      >
        <div className="space-y-4">
          <Input
            label="Counter price (BDT)"
            type="number"
            required
            value={counterPrice}
            onChange={(e) => setCounterPrice(e.target.value)}
          />
          <Input
            label="Note to buyer"
            value={counterNote}
            onChange={(e) => setCounterNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCounterTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={async () => {
                if (!counterTarget) return;
                await handleRespond(counterTarget.id, 'countered', {
                  counterPriceBdt: Number(counterPrice),
                  note: counterNote,
                });
                setCounterTarget(null);
              }}
            >
              Send counter offer
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
