import React from 'react';

interface UiInputProps {
  type?: 'text' | 'email' | 'password' | 'number';
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  disabled?: boolean;
}

export const UiInput: React.FC<UiInputProps> = ({
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  disabled = false
}) => {
  const baseClasses = `
    w-full px-4 py-2
    border rounded-[var(--radius-md)]
    transition-colors duration-200
    focus:outline-none focus:ring-2
  `;

  const stateClasses = error
    ? 'border-[var(--color-error)] focus:ring-[var(--color-error)]'
    : 'border-gray-300 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)]';

  return (
    <div className="w-full">
      <input
        type={type}
        className={`${baseClasses} ${stateClasses} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      {error && (
        <p className="mt-1 text-sm text-[var(--color-error)]">{error}</p>
      )}
    </div>
  );
};