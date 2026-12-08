import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { cartService, ordersService } from '../../services/marketService';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { useToast } from '../../components/ui/Toast';

export function CheckoutPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [buyerName, setBuyerName] = useState(user?.name ?? '');
  const [buyerPhone, setBuyerPhone] = useState(user?.phone ?? '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash_on_delivery' | 'arranged_with_seller'>(
    'cash_on_delivery',
  );
  const [submitting, setSubmitting] = useState(false);

  const { data: cart = [] } = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => (user ? cartService.get(user.id) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Your cart is empty', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const orders = await ordersService.place(user, {
        buyerName,
        buyerPhone,
        shippingAddress,
        paymentMethod,
      });
      await queryClient.invalidateQueries({ queryKey: ['cart', user.id] });
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      showToast(`Placed ${orders.length} order(s) successfully!`);
      navigate('/orders');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Checkout failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-[#12372A]">{t('market.checkoutTitle')}</h1>

      <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6">
        <div className="rounded-xl border border-[#C8962E]/40 bg-[#F6EBD3]/65 p-3.5 text-sm text-[#12372A]">
          {t('market.paymentNotice')}
        </div>

        <Input
          label={t('auth.name')}
          required
          value={buyerName}
          onChange={(e) => setBuyerName(e.target.value)}
        />
        <Input
          label={t('auth.phone')}
          required
          placeholder="+8801..."
          value={buyerPhone}
          onChange={(e) => setBuyerPhone(e.target.value)}
        />
        <Textarea
          label="Delivery address"
          required
          placeholder="House, road, area, district..."
          value={shippingAddress}
          onChange={(e) => setShippingAddress(e.target.value)}
        />
        <Select
          label="Payment arrangement"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
        >
          <option value="cash_on_delivery">Cash on delivery</option>
          <option value="arranged_with_seller">Arranged directly with seller</option>
        </Select>

        <Button type="submit" loading={submitting} className="w-full">
          {t('market.placeOrder')}
        </Button>
      </form>
    </div>
  );
}
