import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { sampleService } from '../../services/sampleService';
import { tradingService } from '../../services/tradingService';
import { JUTE_DISTRICTS, createSampleImagesSvg } from '../../utils/format';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormFields';
import { ImageUploader, type UploadedImageItem } from '../../components/ui/ImageUploader';
import { useToast } from '../../components/ui/Toast';
import type { JuteVariety } from '../../types';

export function PublishBatchPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const { data: mySamples = [] } = useQuery({
    queryKey: ['my-samples-for-batch', user?.id],
    queryFn: () => (user ? sampleService.list(user) : Promise.resolve([])),
    enabled: Boolean(user),
  });

  const preselectedId = searchParams.get('sampleId') ?? '';
  const [passportSampleId, setPassportSampleId] = useState(preselectedId);
  const [variety, setVariety] = useState<JuteVariety>('Tossa');
  const [quantity, setQuantity] = useState('25');
  const [unit, setUnit] = useState<'kg' | 'maund' | 'bale'>('maund');
  const [district, setDistrict] = useState(user?.district ?? 'Faridpur');
  const [harvestInfo, setHarvestInfo] = useState('');
  const [expectedPriceBdt, setExpectedPriceBdt] = useState('3300');
  const [photos, setPhotos] = useState<UploadedImageItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const batch = await tradingService.createBatch(user, {
        variety,
        quantity: Number(quantity),
        unit,
        district,
        harvestInfo,
        expectedPriceBdt: Number(expectedPriceBdt),
        photos:
          photos.length > 0
            ? photos.map((p) => p.url)
            : [createSampleImagesSvg(`${district} ${variety} Batch`, 'golden')],
        passportSampleId: passportSampleId || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['batches'] });
      showToast(`Batch ${batch.batchCode} published!`);
      navigate(`/trading/${batch.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title={t('trading.publishBatch')}>
      <form onSubmit={handleSubmit} className="card-surface max-w-2xl space-y-4 p-6">
        <Select
          label={t('trading.linkedPassport')}
          value={passportSampleId}
          onChange={(e) => {
            const id = e.target.value;
            setPassportSampleId(id);
            const found = mySamples.find((s) => s.id === id);
            if (found) {
              setVariety(found.variety);
              setDistrict(found.district);
            }
          }}
          hint="Linking an expert-confirmed passport builds buyer confidence."
        >
          <option value="">No linked passport</option>
          {mySamples.map((s) => (
            <option key={s.id} value={s.id}>
              {s.sampleCode} — {s.variety} ({s.expertReview?.confirmedGrade ?? s.status})
            </option>
          ))}
        </Select>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={t('trading.variety')}
            value={variety}
            onChange={(e) => setVariety(e.target.value as JuteVariety)}
          >
            <option value="Tossa">Tossa</option>
            <option value="White/Deshi">White/Deshi</option>
          </Select>
          <Select
            label={t('quality.district')}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            {JUTE_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label={t('trading.quantity')}
            type="number"
            required
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <Select
            label={t('trading.unit')}
            value={unit}
            onChange={(e) => setUnit(e.target.value as typeof unit)}
          >
            <option value="maund">Maund (40 kg)</option>
            <option value="kg">kg</option>
            <option value="bale">Bale</option>
          </Select>
          <Input
            label={t('trading.expectedPrice')}
            type="number"
            required
            min={1}
            value={expectedPriceBdt}
            onChange={(e) => setExpectedPriceBdt(e.target.value)}
          />
        </div>

        <Textarea
          label="Harvest & storage info"
          required
          placeholder="Harvest month, storage condition, pickup ghat..."
          value={harvestInfo}
          onChange={(e) => setHarvestInfo(e.target.value)}
        />

        <ImageUploader label="Batch photos" images={photos} onChange={setPhotos} />

        <Button type="submit" loading={submitting}>
          {t('trading.publishBatch')}
        </Button>
      </form>
    </DashboardLayout>
  );
}
