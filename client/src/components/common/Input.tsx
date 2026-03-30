import { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>}
        <div className="relative">
          {icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary">{icon}</div>}
          <input
            ref={ref}
            className={`w-full h-10 px-3 ${icon ? 'pl-10' : ''} rounded-lg bg-bg-tertiary border border-border text-text-primary placeholder-text-tertiary text-sm transition-colors focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/40 disabled:opacity-50 disabled:cursor-not-allowed ${error ? 'border-[var(--color-error)]' : ''} ${className}`}
            {...props}
          />
        </div>
        {error && <p className="mt-1 text-xs text-[var(--color-error)]">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
