import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { productsService } from '../../services/marketService';
import { createProductSvg, formatCurrencyBdt } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { ImageUploader, type UploadedImageItem } from '../../components/ui/ImageUploader';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, Skeleton } from '../../components/ui/DataStates';
import { useToast } from '../../components/ui/Toast';
import type { Product, ProductCategory } from '../../types';

export function SellerProductsPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['seller-products', user?.id],
    queryFn: () => (user ? productsService.listBySeller(user.id) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Fashion');
  const [description, setDescription] = useState('');
  const [priceBdt, setPriceBdt] = useState('500');
  const [stock, setStock] = useState('10');
  const [deliveryEstimate, setDeliveryEstimate] = useState('3–5 days');
  const [customizable, setCustomizable] = useState(false);
  const [customizationNote, setCustomizationNote] = useState('');
  const [images, setImages] = useState<UploadedImageItem[]>([]);

  if (!user) return null;

  const openAdd = () => {
    setEditing(null);
    setName('');
    setNameBn('');
    setCategory('Fashion');
    setDescription('');
    setPriceBdt('500');
    setStock('10');
    setDeliveryEstimate('3–5 days');
    setCustomizable(false);
    setCustomizationNote('');
    setImages([]);
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setNameBn(p.nameBn ?? '');
    setCategory(p.category);
    setDescription(p.description);
    setPriceBdt(String(p.priceBdt));
    setStock(String(p.stock));
    setDeliveryEstimate(p.deliveryEstimate);
    setCustomizable(p.customizable);
    setCustomizationNote(p.customizationNote ?? '');
    setImages(p.images.map((url) => ({ url })));
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalImages =
      images.length > 0
        ? images.map((i) => i.url)
        : [createProductSvg(name, category)];

    if (editing) {
      await productsService.update(editing.id, {
        name,
        nameBn: nameBn || undefined,
        category,
        description,
        priceBdt: Number(priceBdt),
        stock: Number(stock),
        images: finalImages,
        deliveryEstimate,
        customizable,
        customizationNote: customizationNote || undefined,
        innovative: category === 'Innovative',
      });
      showToast('Product updated');
    } else {
      await productsService.create(user, {
        name,
        nameBn: nameBn || undefined,
        category,
        description,
        priceBdt: Number(priceBdt),
        stock: Number(stock),
        images: finalImages,
        deliveryEstimate,
        customizable,
        customizationNote: customizationNote || undefined,
        innovative: category === 'Innovative',
      });
      showToast('Product published to marketplace');
    }
    setFormOpen(false);
    await queryClient.invalidateQueries({ queryKey: ['seller-products', user.id] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await productsService.archive(deleteTarget.id);
    setDeleteTarget(null);
    await queryClient.invalidateQueries({ queryKey: ['seller-products', user.id] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    showToast(res.archived ? 'Product archived (existing orders preserved)' : 'Product deleted');
  };

  return (
    <DashboardLayout title={t('seller.manageProducts')}>
      <div className="mb-5">
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          {t('seller.addProduct')}
        </Button>
      </div>

      {isLoading ? (
        <Skeleton rows={3} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products listed yet"
          action={<Button onClick={openAdd}>{t('seller.addProduct')}</Button>}
        />
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <div
              key={p.id}
              className="card-surface flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div className="flex items-center gap-3">
                <img
                  src={p.images[0]}
                  alt={p.name}
                  className="h-16 w-16 rounded-xl object-cover"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-[#12372A]">{p.name}</h2>
                    {p.archived && (
                      <span className="rounded-full bg-[#E5E0D5] px-2 py-0.5 text-xs font-semibold">
                        Archived
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#555F59]">
                    {p.category} • {formatCurrencyBdt(p.priceBdt, lang)} • Stock: {p.stock}
                  </p>
                </div>
              </div>

              {!p.archived && (
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => openEdit(p)}>
                    <Edit3 className="h-4 w-4" />
                    {t('common.edit')}
                  </Button>
                  <Button variant="danger" onClick={() => setDeleteTarget(p)}>
                    <Trash2 className="h-4 w-4" />
                    {t('common.delete')}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t('seller.editProduct') : t('seller.addProduct')}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Product name (English)"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Product name (Bangla, optional)"
            value={nameBn}
            onChange={(e) => setNameBn(e.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-3">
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
            <Input
              label="Price (BDT)"
              type="number"
              required
              min={1}
              value={priceBdt}
              onChange={(e) => setPriceBdt(e.target.value)}
            />
            <Input
              label="Stock"
              type="number"
              required
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
            />
          </div>
          <Textarea
            label="Description"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Input
            label="Delivery estimate"
            required
            value={deliveryEstimate}
            onChange={(e) => setDeliveryEstimate(e.target.value)}
          />
          <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#12372A]">
            <input
              type="checkbox"
              checked={customizable}
              onChange={(e) => setCustomizable(e.target.checked)}
              className="h-4 w-4 accent-[#1F6B45]"
            />
            Customization available
          </label>
          {customizable && (
            <Input
              label="Customization note"
              value={customizationNote}
              onChange={(e) => setCustomizationNote(e.target.value)}
            />
          )}
          <ImageUploader
            label="Product images"
            images={images}
            onChange={setImages}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit">{t('common.save')}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm removal"
      >
        <p className="text-sm text-[#313A34]">{t('seller.archiveConfirm')}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" onClick={() => void handleConfirmDelete()}>
            {t('common.confirm')}
          </Button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
