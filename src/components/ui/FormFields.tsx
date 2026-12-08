import React from 'react';

interface BaseFieldProps {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  required?: boolean;
}

type InputProps = BaseFieldProps & React.InputHTMLAttributes<HTMLInputElement>;
type SelectProps = BaseFieldProps & React.SelectHTMLAttributes<HTMLSelectElement>;
type TextareaProps = BaseFieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const fieldBaseClass =
  'w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-base text-[#1E2420] placeholder:text-[#6B726D] min-h-[44px] transition-colors focus:border-[#1F6B45] focus:outline-none';

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, required, className = '', ...rest },
  ref,
) {
  const fieldId = id ?? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold text-[#12372A]">
        {label}
        {required && <span className="ml-1 text-[#B3261E]">*</span>}
      </label>
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`${fieldBaseClass} ${error ? 'border-[#B3261E]' : 'border-[#CFC9BA]'} ${className}`}
        {...rest}
      />
      {hint && !error && <p className="text-xs text-[#555F59]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#B3261E]">{error}</p>}
    </div>
  );
});

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, id, required, children, className = '', ...rest },
  ref,
) {
  const fieldId = id ?? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold text-[#12372A]">
        {label}
        {required && <span className="ml-1 text-[#B3261E]">*</span>}
      </label>
      <select
        ref={ref}
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`${fieldBaseClass} ${error ? 'border-[#B3261E]' : 'border-[#CFC9BA]'} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {hint && !error && <p className="text-xs text-[#555F59]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#B3261E]">{error}</p>}
    </div>
  );
});

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, id, required, className = '', rows = 3, ...rest },
  ref,
) {
  const fieldId = id ?? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold text-[#12372A]">
        {label}
        {required && <span className="ml-1 text-[#B3261E]">*</span>}
      </label>
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-base text-[#1E2420] placeholder:text-[#6B726D] transition-colors focus:border-[#1F6B45] focus:outline-none ${
          error ? 'border-[#B3261E]' : 'border-[#CFC9BA]'
        } ${className}`}
        {...rest}
      />
      {hint && !error && <p className="text-xs text-[#555F59]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#B3261E]">{error}</p>}
    </div>
  );
});
