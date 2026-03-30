import { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>}
        <div className="relative">
          <select
            ref={ref}
            className={`w-full h-10 pl-3 pr-8 rounded-lg bg-bg-tertiary border border-border text-text-primary text-sm appearance-none transition-colors focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/40 ${error ? 'border-[var(--color-error)]' : ''} ${className}`}
            {...props}
          >
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
        </div>
        {error && <p className="mt-1 text-xs text-[var(--color-error)]">{error}</p>}
      </div>
    );
  }
);
Select.displayName = 'Select';
