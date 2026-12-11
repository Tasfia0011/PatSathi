import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark' | 'lime';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  size?: 'md' | 'lg';
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#1F6B45] text-white hover:bg-[#12372A] disabled:bg-[#1F6B45]/50 border border-transparent',
  secondary:
    'bg-[#F6EBD3] text-[#12372A] hover:bg-[#ebd9b1] disabled:opacity-50 border border-[#C8962E]/40',
  ghost:
    'bg-transparent text-[#12372A] hover:bg-[#E3F1E8] disabled:opacity-50 border border-[#D4CFC2]',
  danger:
    'bg-[#B3261E] text-white hover:bg-[#8E1C16] disabled:bg-[#B3261E]/50 border border-transparent',
  dark:
    'bg-[#12372A] text-white hover:bg-[#1F6B45] disabled:bg-[#12372A]/50 border border-transparent',
  lime:
    'bg-[#CDE649] text-[#12372A] hover:bg-[#bdd838] disabled:opacity-50 border border-[#12372A]/25 font-extrabold',
};

export function Button({
  variant = 'primary',
  loading = false,
  disabled = false,
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const sizeClass = size === 'lg' ? 'px-6 py-3 text-base' : 'px-4 py-2.5 text-sm sm:text-base';
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClass} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
