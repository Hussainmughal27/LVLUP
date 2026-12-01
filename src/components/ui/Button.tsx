import React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  full?: boolean;
  size?: 'md' | 'lg';
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink active:opacity-90',
  secondary: 'border border-line bg-surface text-ink active:bg-elevated',
  ghost: 'text-muted active:text-ink',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  full = false,
  size = 'md',
  className = '',
  children,
  ...rest
}) => (
  <button
    type="button"
    className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 font-extrabold disabled:opacity-40 ${
      size === 'lg' ? 'min-h-14 text-base' : 'min-h-12 text-sm'
    } ${VARIANTS[variant]} ${full ? 'w-full' : ''} ${className}`}
    {...rest}
  >
    {children}
  </button>
);
