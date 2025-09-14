import { useState, useEffect, useCallback } from 'react';
import { ModuleCapabilities } from '../types/modules';

// Global module capabilities cache
let capabilitiesCache: ModuleCapabilities[] | null = null;
let capabilitiesPromise: Promise<ModuleCapabilities[]> | null = null;

/**
 * Hook to check module access permissions
 */
export function useModuleAccess(moduleKey: string, feature?: string) {
  const [capabilities, setCapabilities] = useState<ModuleCapabilities[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCapabilities = useCallback(async () => {
    try {
      // Use cached capabilities if available
      if (capabilitiesCache) {
        setCapabilities(capabilitiesCache);
        setIsLoading(false);
        return;
      }

      // If already fetching, wait for the existing promise
      if (capabilitiesPromise) {
        const caps = await capabilitiesPromise;
        setCapabilities(caps);
        setIsLoading(false);
        return;
      }

      // Start new fetch
      capabilitiesPromise = fetch('/api/me/capabilities', {
        credentials: 'include',
      })
        .then(res => {
          if (!res.ok) throw new Error('Failed to fetch capabilities');
          return res.json();
        })
        .then(data => {
          capabilitiesCache = data.capabilities;
          return data.capabilities;
        });

      const caps = await capabilitiesPromise;
      setCapabilities(caps);
      setIsLoading(false);
    } catch (err) {
      console.error('Failed to fetch module capabilities:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsLoading(false);
      capabilitiesPromise = null; // Reset on error
    }
  }, []);

  useEffect(() => {
    fetchCapabilities();
  }, [fetchCapabilities]);

  const moduleCapability = capabilities.find(cap => cap.moduleKey === moduleKey);

  const hasAccess = moduleCapability
    ? moduleCapability.enabled &&
      moduleCapability.visible &&
      (!feature || moduleCapability.features?.includes(feature))
    : false;

  return {
    hasAccess,
    isLoading,
    error,
    capabilities,
    refreshCapabilities: () => {
      capabilitiesCache = null;
      capabilitiesPromise = null;
      fetchCapabilities();
    },
  };
}

/**
 * Hook to get all module capabilities
 */
export function useModuleCapabilities() {
  const [capabilities, setCapabilities] = useState<ModuleCapabilities[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadCapabilities() {
      try {
        if (capabilitiesCache) {
          setCapabilities(capabilitiesCache);
          setIsLoading(false);
          return;
        }

        const response = await fetch('/api/me/capabilities', {
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error('Failed to fetch capabilities');
        }

        const data = await response.json();
        capabilitiesCache = data.capabilities;
        setCapabilities(data.capabilities);
      } catch (error) {
        console.error('Failed to load capabilities:', error);
        setCapabilities([]);
      } finally {
        setIsLoading(false);
      }
    }

    loadCapabilities();
  }, []);

  return { capabilities, isLoading };
}