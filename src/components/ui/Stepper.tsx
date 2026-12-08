import { Check } from 'lucide-react';

export function Stepper({
  steps,
  currentStep,
  onStepClick,
}: {
  steps: string[];
  currentStep: number;
  onStepClick?: (index: number) => void;
}) {
  return (
    <nav aria-label="Progress steps" className="mb-6">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((label, idx) => {
          const done = idx < currentStep;
          const active = idx === currentStep;
          return (
            <li key={label}>
              <button
                type="button"
                disabled={!onStepClick || idx > currentStep}
                onClick={() => onStepClick && idx <= currentStep && onStepClick(idx)}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors ${
                  active
                    ? 'border-[#1F6B45] bg-[#E3F1E8] text-[#12372A]'
                    : done
                      ? 'border-[#1F6B45]/40 bg-white text-[#1F6B45]'
                      : 'border-[#E5E0D5] bg-white/60 text-[#5C6660]'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    active
                      ? 'bg-[#1F6B45] text-white'
                      : done
                        ? 'bg-[#E3F1E8] text-[#1F6B45]'
                        : 'bg-[#E5E0D5] text-[#5C6660]'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                </span>
                <span className="truncate">{label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
