import { InputHTMLAttributes } from 'react';

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
}

export function TextInput({ value, onChange, className = '', ...props }: TextInputProps) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`min-h-11 rounded-md border border-chrome-neutral-700 bg-surface-container-high px-3 py-1.5 text-sm text-chrome-neutral-200 outline-none transition-colors duration-200 ease-out hover:border-chrome-neutral-600 focus:border-chrome-neutral-500 disabled:opacity-50 placeholder:text-chrome-neutral-500 md:min-h-0 ${className}`}
      {...props}
    />
  );
}
