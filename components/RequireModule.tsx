import React, { ReactNode } from 'react';
import { useModuleAccess } from '../hooks/useModuleAccess';

interface RequireModuleProps {
  moduleKey: string;
  feature?: string;
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Component to conditionally render content based on module access
 */
export const RequireModule: React.FC<RequireModuleProps> = ({
  moduleKey,
  feature,
  fallback = null,
  children,
}) => {
  const { hasAccess, isLoading } = useModuleAccess(moduleKey, feature);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="bg-muted/50 border border-border rounded-lg p-8 text-center">
        <div className="text-muted-foreground mb-2">
          <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h3 className="text-lg font-medium mb-1">Module Not Available</h3>
          <p className="text-sm">
            {feature
              ? `The feature "${feature}" in module "${moduleKey}" is not enabled for your account.`
              : `The module "${moduleKey}" is not enabled for your account.`}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

/**
 * HOC version for wrapping components
 */
export function withModuleAccess<P extends object>(
  Component: React.ComponentType<P>,
  moduleKey: string,
  feature?: string
) {
  return (props: P) => (
    <RequireModule moduleKey={moduleKey} feature={feature}>
      <Component {...props} />
    </RequireModule>
  );
}