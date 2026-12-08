import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { customRequestService } from '../../services/marketService';
import { JUTE_DISTRICTS, formatCurrencyBdt } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, Skeleton } from '../../components/ui/DataStates';
import { useToast } from '../../components/ui/Toast';
import type { CustomBulkRequest, ProductCategory } from '../../types';

export function CustomRequestsPage() {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['custom-requests'],
    queryFn: () => customRequestService.list(),
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Packaging');
  const [quantity, setQuantity] = useState('100');
  const [targetBudgetBdt, setTargetBudgetBdt] = useState('');
  const [district, setDistrict] = useState(user?.district ?? 'Dhaka');
  const [specifications, setSpecifications] = useState('');

  const [quoteTarget, setQuoteTarget] = useState<CustomBulkRequest | null>(null);
  const [quotedPriceBdt, setQuotedPriceBdt] = useState('');
  const [leadTimeDays, setLeadTimeDays] = useState('10');
  const [quoteNote, setQuoteNote] = useState('');

  if (!user) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await customRequestService.create(user, {
      title,
      category,
      quantity: Number(quantity),
      targetBudgetBdt: targetBudgetBdt ? Number(targetBudgetBdt) : undefined,
      specifications,
      district,
    });
    setCreateOpen(false);
    setTitle('');
    setSpecifications('');
    await queryClient.invalidateQueries({ queryKey: ['custom-requests'] });
    showToast('Custom bulk request posted');
  };

  const handleQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteTarget) return;
    await customRequestService.respond(quoteTarget.id, user, {
      quotedPriceBdt: Number(quotedPriceBdt),
      leadTimeDays: Number(leadTimeDays),
      note: quoteNote,
    });
    setQuoteTarget(null);
    await queryClient.invalidateQueries({ queryKey: ['custom-requests'] });
    showToast('Quote sent to buyer');
  };

  return (
    <DashboardLayout
      title="Custom & Bulk Jute Product Requests"
      subtitle="Request custom branding, corporate packaging, or bulk artisan orders."
    >
      <div className="mb-5">
        <Button onClick={() => setCreateOpen(true)}>Post custom / bulk request</Button>
      </div>

      {isLoading ? (
        <Skeleton rows={3} />
      ) : requests.length === 0 ? (
        <EmptyState title="No custom requests posted yet" />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req.id} className="card-surface space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase text-[#1F6B45]">
                    {req.category} • {req.district}
                  </span>
                  <h2 className="text-lg font-extrabold text-[#12372A]">{req.title}</h2>
                  <p className="text-xs text-[#555F59]">
                    Requested by {req.buyerName} • Quantity: {req.quantity}
                    {req.targetBudgetBdt
                      ? ` • Budget: ${formatCurrencyBdt(req.targetBudgetBdt, lang)}`
                      : ''}
                  </p>
                </div>
                <StatusBadge status={req.status} />
              </div>

              <p className="text-sm text-[#313A34]">{req.specifications}</p>

              {req.responses.length > 0 && (
                <div className="space-y-2 rounded-xl bg-[#FBF9F4] p-3">
                  <p className="text-xs font-bold uppercase text-[#12372A]">Seller quotes</p>
                  {req.responses.map((r) => (
                    <div key={r.id} className="rounded-lg border border-[#E5E0D5] bg-white p-2.5 text-sm">
                      <div className="flex justify-between font-bold text-[#12372A]">
                        <span>{r.shopName}</span>
                        <span>{formatCurrencyBdt(r.quotedPriceBdt, lang)}</span>
                      </div>
                      <p className="text-xs text-[#555F59]">
                        Lead time: {r.leadTimeDays} days — {r.note}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {user.sellerStatus === 'approved' && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuoteTarget(req);
                    setQuotedPriceBdt(String(req.targetBudgetBdt ?? 25000));
                  }}
                >
                  Send seller quote
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New custom request">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Request title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
            >
              <option value="Fashion">Fashion</option>
              <option value="Home Décor">Home Décor</option>
              <option value="Furniture">Furniture</option>
              <option value="Packaging">Packaging</option>
              <option value="Lifestyle">Lifestyle</option>
              <option value="Innovative">Innovative</option>
            </Select>
            <Select label="District" value={district} onChange={(e) => setDistrict(e.target.value)}>
              {JUTE_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Quantity"
              type="number"
              required
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
            <Input
              label="Target budget (BDT, optional)"
              type="number"
              value={targetBudgetBdt}
              onChange={(e) => setTargetBudgetBdt(e.target.value)}
            />
          </div>
          <Textarea
            label="Specifications"
            required
            value={specifications}
            onChange={(e) => setSpecifications(e.target.value)}
          />
          <Button type="submit" className="w-full">
            Submit request
          </Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(quoteTarget)}
        onClose={() => setQuoteTarget(null)}
        title="Send seller quote"
      >
        <form onSubmit={handleQuote} className="space-y-4">
          <Input
            label="Total quoted price (BDT)"
            type="number"
            required
            value={quotedPriceBdt}
            onChange={(e) => setQuotedPriceBdt(e.target.value)}
          />
          <Input
            label="Estimated lead time (days)"
            type="number"
            required
            value={leadTimeDays}
            onChange={(e) => setLeadTimeDays(e.target.value)}
          />
          <Textarea
            label="Production & delivery note"
            required
            value={quoteNote}
            onChange={(e) => setQuoteNote(e.target.value)}
          />
          <Button type="submit" className="w-full">
            Send quote
          </Button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
