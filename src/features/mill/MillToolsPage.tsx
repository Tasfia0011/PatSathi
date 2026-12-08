import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, CheckCircle2, Factory, Wrench } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { tradingService } from '../../services/tradingService';
import { intelligenceService } from '../../services/intelligenceService';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { DataLabel, StatusBadge } from '../../components/ui/Badge';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { useToast } from '../../components/ui/Toast';
import type { JuteVariety, ProductionLossLog } from '../../types';

export function MillToolsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: batches = [] } = useQuery({
    queryKey: ['mill-batches'],
    queryFn: () => tradingService.listBatches(),
  });

  const { data: machines = [] } = useQuery({
    queryKey: ['mill-machines'],
    queryFn: () => intelligenceService.listMachines(),
  });

  const { data: lossLogs = [] } = useQuery({
    queryKey: ['mill-loss-logs'],
    queryFn: () => intelligenceService.listLossLogs(),
  });

  // Mill Requirement Analyzer
  const [specVariety, setSpecVariety] = useState<JuteVariety | 'All'>('Tossa');
  const [specMinQty, setSpecMinQty] = useState('20');
  const [specMaxPrice, setSpecMaxPrice] = useState('3500');
  const [requireConfirmed, setRequireConfirmed] = useState(true);

  // Production Planner & Inventory Forecasting
  const [dailyLoomTargetKg, setDailyLoomTargetKg] = useState('650');
  const [currentStockMaund, setCurrentStockMaund] = useState('85');
  const [pendingOrderKg, setPendingOrderKg] = useState('4200');

  // New Loss Log
  const [lossStage, setLossStage] = useState<ProductionLossLog['stage']>('Carding');
  const [lossInputKg, setLossInputKg] = useState('500');
  const [lossOutputKg, setLossOutputKg] = useState('472');
  const [lossCause, setLossCause] = useState('Short fibre drop during breaker carding');

  const batchFits = intelligenceService.analyzeMillFit(batches, {
    variety: specVariety,
    minQuantity: Number(specMinQty) || 0,
    maxPriceBdt: Number(specMaxPrice) || 99999,
    requireConfirmed,
  });

  const availableFibreKg = (Number(currentStockMaund) || 0) * 40;
  const dailyKg = Math.max(50, Number(dailyLoomTargetKg) || 500);
  const orderKg = Number(pendingOrderKg) || 0;
  const daysToFulfill = Math.ceil(orderKg / dailyKg);
  const stockGapKg = Math.max(0, orderKg - availableFibreKg);

  const forecastData = [1, 2, 3, 4].map((wk) => ({
    week: `Week ${wk}`,
    projectedDemandKg: Math.round(dailyKg * 6 * (1 + wk * 0.06)),
    remainingStockKg: Math.max(0, availableFibreKg - dailyKg * 6 * wk),
  }));

  const handleLogMachineRun = async (id: string) => {
    try {
      await intelligenceService.logMachineHours(id, 45, 'Elevated', 62);
      await queryClient.invalidateQueries({ queryKey: ['mill-machines'] });
      showToast('Logged +45 operating hours');
    } catch {
      showToast('Sign in to update machine runtime in Supabase', 'error');
    }
  };

  const handleServiceMachine = async (id: string) => {
    try {
      await intelligenceService.resetMachineService(id);
      await queryClient.invalidateQueries({ queryKey: ['mill-machines'] });
      showToast('Machine marked serviced');
    } catch {
      showToast('Sign in to mark machine serviced in Supabase', 'error');
    }
  };

  const handleAddLoss = async (e: React.FormEvent) => {
    e.preventDefault();
    const inp = Number(lossInputKg) || 0;
    const out = Number(lossOutputKg) || 0;
    await intelligenceService.addLossLog(
      {
        stage: lossStage,
        inputKg: inp,
        outputKg: out,
        lossKg: Math.max(0, inp - out),
        cause: lossCause,
      },
      user?.id,
    );
    await queryClient.invalidateQueries({ queryKey: ['mill-loss-logs'] });
    showToast(
      user
        ? 'Production loss record saved to Supabase'
        : 'Loss record saved locally (sign in to save to cloud)',
    );
  };

  return (
    <DashboardLayout
      title="Mill Requirement Analyzer, Planner & Maintenance"
      subtitle="Screen raw-jute batches against mill specs, plan loom runs, forecast raw material stock, and track maintenance & fibre loss."
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CDE649] px-3 py-1 text-xs font-extrabold text-[#12372A]">
            <Factory className="h-3.5 w-3.5" aria-hidden="true" />
            Smart Mill & Manufacturing Tools
          </span>
          <DataLabel type="Indicative" size="lg" />
        </div>

      {/* 1. Mill Requirement Analyzer */}
      <section className="card-surface space-y-5 p-6">
        <h2 className="text-lg font-extrabold text-[#12372A]">Mill Requirement Analyzer</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Required variety"
            value={specVariety}
            onChange={(e) => setSpecVariety(e.target.value as JuteVariety | 'All')}
          >
            <option value="All">Any</option>
            <option value="Tossa">Tossa</option>
            <option value="White/Deshi">White/Deshi</option>
          </Select>
          <Input
            label="Minimum quantity (units)"
            type="number"
            value={specMinQty}
            onChange={(e) => setSpecMinQty(e.target.value)}
          />
          <Input
            label="Max unit price (BDT)"
            type="number"
            value={specMaxPrice}
            onChange={(e) => setSpecMaxPrice(e.target.value)}
          />
          <label className="flex min-h-[44px] items-center gap-2 self-end rounded-xl border border-[#CFC9BA] px-3 text-xs font-bold text-[#12372A]">
            <input
              type="checkbox"
              checked={requireConfirmed}
              onChange={(e) => setRequireConfirmed(e.target.checked)}
              className="h-4 w-4 accent-[#1F6B45]"
            />
            Require Expert Confirmed Passport
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {batchFits.map(({ batch, fitScore, reasons }) => (
            <div key={batch.id} className="rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4] p-4">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm text-[#12372A]">
                  {batch.batchCode} — {batch.variety} ({batch.quantity} {batch.unit})
                </strong>
                <StatusBadge
                  status={fitScore >= 80 ? 'approved' : fitScore >= 50 ? 'pending' : 'rejected'}
                  label={`Fit: ${fitScore}%`}
                />
              </div>
              <p className="mt-1 text-xs text-[#555F59]">
                {batch.district} • BDT {batch.expectedPriceBdt}/{batch.unit} • {batch.gradeLabel ?? 'No grade'}
              </p>
              {reasons.length > 0 ? (
                <ul className="mt-2 space-y-0.5 text-xs text-[#8A5300]">
                  {reasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs font-semibold text-[#1F6B45]">
                  ✓ Meets all mill specification criteria.
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 2. Production Planner & 3. Inventory Forecasting */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface space-y-4 p-6 lg:col-span-5">
          <h2 className="text-lg font-extrabold text-[#12372A]">
            Production Planner & Stock Gap
          </h2>
          <Input
            label="Daily spinning/loom output target (kg/day)"
            type="number"
            value={dailyLoomTargetKg}
            onChange={(e) => setDailyLoomTargetKg(e.target.value)}
          />
          <Input
            label="Current raw jute in godown (maund)"
            type="number"
            value={currentStockMaund}
            onChange={(e) => setCurrentStockMaund(e.target.value)}
          />
          <Input
            label="Open mill orders (kg)"
            type="number"
            value={pendingOrderKg}
            onChange={(e) => setPendingOrderKg(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#E3F1E8] p-4 text-xs">
            <div>
              <span className="text-[#555F59]">Available Stock</span>
              <p className="text-lg font-extrabold text-[#12372A]">{availableFibreKg} kg</p>
            </div>
            <div>
              <span className="text-[#555F59]">Run Duration</span>
              <p className="text-lg font-extrabold text-[#1F6B45]">{daysToFulfill} days</p>
            </div>
            <div className="col-span-2 border-t border-[#1F6B45]/20 pt-2">
              {stockGapKg > 0 ? (
                <p className="font-bold text-[#B3261E]">
                  Reorder alert: Shortfall of {stockGapKg} kg ({Math.ceil(stockGapKg / 40)} maund) to complete orders.
                </p>
              ) : (
                <p className="font-bold text-[#1F6B45]">
                  Sufficient raw jute stock to fulfil open orders.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#12372A]">
              4-Week Inventory Forecasting (kg)
            </h2>
            <DataLabel type="Indicative" />
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecastData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D5" />
                <XAxis dataKey="week" stroke="#12372A" fontSize={12} />
                <YAxis stroke="#12372A" fontSize={12} />
                <Tooltip />
                <Bar dataKey="projectedDemandKg" name="Demand (kg)" fill="#12372A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="remainingStockKg" name="Remaining Stock (kg)" fill="#C8962E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 4. Machine Maintenance Alerts */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#12372A]">
          <Wrench className="h-5 w-5 text-[#1F6B45]" aria-hidden="true" />
          Machine Maintenance Alerts
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {machines.map((m) => {
            const overdue =
              m.hoursSinceService >= m.serviceIntervalHours || m.vibrationStatus !== 'Normal';
            return (
              <div key={m.id} className="card-surface flex flex-col justify-between gap-3 p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[#12372A]">{m.name}</h3>
                    {overdue ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FDECEC] px-2.5 py-0.5 text-xs font-bold text-[#B3261E]">
                        <AlertTriangle className="h-3.5 w-3.5" /> Maintenance Due
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F1E8] px-2.5 py-0.5 text-xs font-bold text-[#1F6B45]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Healthy
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-[#4A534D]">
                    Stage: <strong>{m.stage}</strong> • Temp: <strong>{m.tempC}°C</strong> • Vibration:{' '}
                    <strong>{m.vibrationStatus}</strong>
                  </p>
                  <p className="mt-1 text-xs text-[#555F59]">
                    Runtime: {m.hoursSinceService} / {m.serviceIntervalHours} hrs
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button variant="ghost" onClick={() => void handleLogMachineRun(m.id)}>
                    +45h run
                  </Button>
                  <Button variant="secondary" onClick={() => void handleServiceMachine(m.id)}>
                    Mark serviced
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Production Loss Analyzer */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleAddLoss} className="card-surface space-y-3 p-5 lg:col-span-5">
          <h2 className="text-lg font-extrabold text-[#12372A]">Production Loss Analyzer</h2>
          <Select
            label="Processing stage"
            value={lossStage}
            onChange={(e) => setLossStage(e.target.value as ProductionLossLog['stage'])}
          >
            <option value="Root Cutting">Root Cutting</option>
            <option value="Carding">Carding</option>
            <option value="Spinning">Spinning</option>
            <option value="Winding">Winding</option>
            <option value="Weaving">Weaving</option>
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Input (kg)"
              type="number"
              value={lossInputKg}
              onChange={(e) => setLossInputKg(e.target.value)}
            />
            <Input
              label="Output (kg)"
              type="number"
              value={lossOutputKg}
              onChange={(e) => setLossOutputKg(e.target.value)}
            />
          </div>
          <Input
            label="Primary cause"
            required
            value={lossCause}
            onChange={(e) => setLossCause(e.target.value)}
          />
          <Button type="submit" className="w-full">
            Record Stage Loss
          </Button>
        </form>

        <div className="lg:col-span-7">
          <ResponsiveTable<ProductionLossLog>
            data={lossLogs}
            rowKey={(l) => l.id}
            columns={[
              { key: 'stage', header: 'Stage', render: (l) => <strong>{l.stage}</strong> },
              { key: 'in', header: 'Input', render: (l) => `${l.inputKg} kg` },
              { key: 'out', header: 'Output', render: (l) => `${l.outputKg} kg` },
              {
                key: 'loss',
                header: 'Loss',
                render: (l) => (
                  <span className="font-bold text-[#B3261E]">
                    {l.lossKg} kg ({l.inputKg > 0 ? ((l.lossKg / l.inputKg) * 100).toFixed(1) : 0}%)
                  </span>
                ),
              },
              { key: 'cause', header: 'Cause', render: (l) => l.cause },
            ]}
          />
        </div>
      </section>
      </div>
    </DashboardLayout>
  );
}
