import React from 'react';

interface UiCardProps {
  title?: string;
  children: React.ReactNode;
  variant?: 'default' | 'bordered' | 'elevated';
}

export const UiCard: React.FC<UiCardProps> = ({
  title,
  children,
  variant = 'default'
}) => {
  const variantClasses = {
    default: 'bg-[var(--color-surface)]',
    bordered: 'bg-white border-2 border-gray-200',
    elevated: 'bg-white shadow-lg'
  };

  return (
    <div className={`
      rounded-[var(--radius-lg)]
      p-[var(--spacing-lg)]
      ${variantClasses[variant]}
    `}>
      {title && (
        <h3 className="text-lg font-semibold mb-[var(--spacing-md)]">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
};