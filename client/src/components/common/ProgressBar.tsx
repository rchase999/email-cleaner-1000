interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  showLabel?: boolean;
  label?: string;
}

const colorMap = {
  default: 'bg-accent',
  success: 'bg-[var(--color-success)]',
  warning: 'bg-[var(--color-warning)]',
  danger: 'bg-[var(--color-error)]',
};

const heightMap = { sm: 'h-1', md: 'h-2', lg: 'h-4' };

export function ProgressBar({ value, max = 100, variant = 'default', size = 'md', animated, showLabel, label }: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="w-full">
      <div className={`w-full ${heightMap[size]} bg-bg-tertiary rounded-full overflow-hidden`}>
        <div
          className={`${heightMap[size]} ${colorMap[variant]} rounded-full transition-all duration-300 ease-out ${animated ? 'animate-pulse' : ''} flex items-center justify-center`}
          style={{ width: `${percent}%` }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
        >
          {showLabel && size === 'lg' && <span className="text-xs font-medium text-white">{label || `${Math.round(percent)}%`}</span>}
        </div>
      </div>
      {showLabel && size !== 'lg' && <p className="mt-1 text-xs text-text-secondary">{label || `${Math.round(percent)}%`}</p>}
    </div>
  );
}
