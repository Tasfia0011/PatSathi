export function CircularRing({
  value,
  size = 120,
  strokeWidth = 10,
  label,
  sublabel,
  color = '#1F6B45',
  trackColor = '#E3F1E8',
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  color?: string;
  trackColor?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className="font-extrabold text-[#12372A]"
            style={{ fontSize: size >= 110 ? '1.5rem' : size >= 80 ? '1.1rem' : '0.9rem' }}
          >
            {clamped}%
          </span>
          {sublabel && (
            <span className="max-w-[75%] text-[10px] font-semibold leading-tight text-[#4A534D]">
              {sublabel}
            </span>
          )}
        </div>
      </div>
      {label && <span className="mt-1.5 text-center text-xs font-bold text-[#12372A]">{label}</span>}
    </div>
  );
}
