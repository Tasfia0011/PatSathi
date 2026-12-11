import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';

export function SensorsPage() {
  const { t } = useTranslation();

  return (
    <DashboardLayout
      title={t('nav.sensors')}
      subtitle="Direct physical IoT moisture hardware integration is planned for a future release."
    >
      <div className="card-surface max-w-2xl p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F6EBD3] text-[#8A5300]">
            <Activity className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <span className="rounded-full bg-[#F6EBD3] px-3 py-0.5 text-xs font-bold text-[#8A5300]">
              {t('common.comingSoon')}
            </span>
            <h2 className="mt-1 text-lg font-extrabold text-[#12372A]">
              Live Moisture Probe Sync
            </h2>
          </div>
        </div>

        <p className="mt-4 text-sm text-[#434A45]">
          In this competition version, physical IoT sensor hardware is out of scope. You can still record manual measurements or test with clearly labelled simulated readings inside the Sample Assessment Wizard.
        </p>

        <div className="mt-5">
          <Link to="/quality/new">
            <Button>Open Sample Wizard</Button>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
