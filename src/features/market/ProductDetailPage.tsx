import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ShoppingCart, Star, Truck } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { cartService, productsService } from '../../services/marketService';
import { adminService } from '../../services/adminService';
import { formatCurrencyBdt, formatDate } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormFields';
import { DataLabel } from '../../components/ui/Badge';
import { ErrorState, Skeleton } from '../../components/ui/DataStates';
import { useToast } from '../../components/ui/Toast';
import { Modal } from '../../components/ui/Modal';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const [qty, setQty] = useState(1);
  const [customNote, setCustomNote] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const { data: product, isLoading, isError, refetch } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productsService.get(id!),
    enabled: Boolean(id),
  });

  const { data: canReview = false } = useQuery({
    queryKey: ['can-review', id, user?.id],
    queryFn: () => productsService.canBuyerReview(id!, user?.id),
    enabled: Boolean(id && user?.id),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Skeleton rows={3} />
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <ErrorState title="Product not found" onRetry={() => void refetch()} />
      </div>
    );
  }

  const title = lang === 'bn' && product.nameBn ? product.nameBn : product.name;
  const desc = lang === 'bn' && product.descriptionBn ? product.descriptionBn : product.description;

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/marketplace/${product.id}` } });
      return;
    }
    await cartService.add(user.id, product.id, qty, customNote || undefined);
    await queryClient.invalidateQueries({ queryKey: ['cart', user.id] });
    showToast(`Added ${qty} × ${title} to cart`);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !comment.trim()) return;
    try {
      await productsService.addReview(product.id, user, { rating, comment: comment.trim() });
      setComment('');
      await queryClient.invalidateQueries({ queryKey: ['product', id] });
      showToast('Verified review published');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add review', 'error');
    }
  };

  const handleReport = async () => {
    if (!user || !reportReason.trim()) return;
    await adminService.createComplaint(user, {
      targetType: 'product',
      targetId: product.id,
      reason: reportReason.trim(),
    });
    setReportOpen(false);
    setReportReason('');
    showToast('Report submitted to moderators');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/marketplace" className="text-sm font-semibold text-[#1F6B45] hover:underline">
        ← {t('market.title')}
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6">
          <div className="card-surface overflow-hidden bg-[#F6EBD3]">
            <img
              src={product.images[0]}
              alt={title}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        {/* Details & Purchase */}
        <div className="space-y-5 lg:col-span-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-[#1F6B45]">
              {product.category}
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-[#12372A] sm:text-3xl">{title}</h1>
            <p className="mt-1 text-sm text-[#555F59]">
              Seller: <strong className="text-[#12372A]">{product.shopName}</strong> ({product.sellerName})
            </p>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-[#12372A]">
              {formatCurrencyBdt(product.priceBdt, lang)}
            </span>
            <span className="text-sm font-semibold text-[#1F6B45]">
              {product.stock > 0 ? `${product.stock} ${t('market.inStock')}` : t('market.outOfStock')}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[#313A34]">{desc}</p>

          <div className="space-y-2 rounded-2xl border border-[#E5E0D5] bg-white p-4 text-sm">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
              <span>
                {t('market.delivery')}: <strong>{product.deliveryEstimate}</strong>
              </span>
            </div>
            {product.customizable && (
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#1F6B45]" aria-hidden="true" />
                <span>
                  {t('market.customization')}
                  {product.customizationNote ? ` — ${product.customizationNote}` : ''}
                </span>
              </div>
            )}
          </div>

          {product.stock > 0 && (
            <div className="card-surface space-y-3 p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  label="Quantity"
                  type="number"
                  min={1}
                  max={product.stock}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))}
                />
                {product.customizable && (
                  <div className="sm:col-span-2">
                    <Input
                      label="Customization note (optional)"
                      placeholder="Size, print text, color..."
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button onClick={() => void handleAddToCart()} className="flex-1">
                  <ShoppingCart className="h-4 w-4" />
                  {t('market.addToCart')}
                </Button>
                <Link to="/custom-requests">
                  <Button variant="secondary">{t('market.contactSeller')}</Button>
                </Link>
              </div>
            </div>
          )}

          {user && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="text-xs font-semibold text-[#555F59] hover:text-[#B3261E] hover:underline"
            >
              Report listing issue
            </button>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-10 space-y-5">
        <h2 className="text-xl font-extrabold text-[#12372A]">
          {t('market.reviews')} ({product.reviews.length})
        </h2>

        {canReview ? (
          <form onSubmit={handleReviewSubmit} className="card-surface max-w-xl space-y-3 p-5">
            <h3 className="text-sm font-bold text-[#12372A]">{t('market.leaveReview')}</h3>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1"
                  aria-label={`${star} stars`}
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= rating ? 'fill-[#C8962E] text-[#C8962E]' : 'text-[#CFC9BA]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <Textarea
              label="Your review"
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <Button type="submit">Publish verified review</Button>
          </form>
        ) : (
          <p className="text-xs text-[#555F59]">{t('market.reviewOnlyDelivered')}</p>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {product.reviews.map((rev) => (
            <div key={rev.id} className="card-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm text-[#12372A]">{rev.buyerName}</strong>
                {rev.verifiedPurchase && <DataLabel type="Verified" />}
              </div>
              <p className="mt-1 text-xs font-bold text-[#8A5300]">
                {'★'.repeat(rev.rating)}
                {'☆'.repeat(5 - rev.rating)}
              </p>
              <p className="mt-2 text-sm text-[#313A34]">{rev.comment}</p>
              <p className="mt-2 text-xs text-[#555F59]">{formatDate(rev.createdAt, lang)}</p>
            </div>
          ))}
        </div>
      </section>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report listing">
        <div className="space-y-4">
          <Textarea
            label="Reason for report"
            required
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
          />
          <Button variant="danger" onClick={() => void handleReport()}>
            Submit report
          </Button>
        </div>
      </Modal>
    </div>
  );
}
