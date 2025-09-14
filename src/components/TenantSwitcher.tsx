import { useEffect, useState } from 'react';
import { supabase, authenticatedFetch } from '@/lib/supabase';

interface Tenant {
  id: string;
  name: string;
  slug: string;
  role: string;
  logoUrl?: string;
}

export default function TenantSwitcher() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [current, setCurrent] = useState<string | null>(
    localStorage.getItem('tenantId')
  );
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newTenantName, setNewTenantName] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    fetchTenants();
  }, []);

  useEffect(() => {
    if (current) {
      localStorage.setItem('tenantId', current);
      // Trigger a custom event for other components to listen to
      window.dispatchEvent(new CustomEvent('tenant-changed', { detail: current }));
    }
  }, [current]);

  const fetchTenants = async () => {
    try {
      const response = await authenticatedFetch('/api/tenants');
      const data = await response.json();

      if (data.tenants) {
        setTenants(data.tenants);

        // Auto-select first tenant if none selected
        if (!current && data.tenants.length > 0) {
          setCurrent(data.tenants[0].id);
        }
      }
    } catch (error) {
      console.error('Failed to fetch tenants:', error);
    } finally {
      setLoading(false);
    }
  };

  const createTenant = async () => {
    if (!newTenantName.trim()) return;

    setCreating(true);
    try {
      const response = await authenticatedFetch('/api/tenants', {
        method: 'POST',
        body: JSON.stringify({ name: newTenantName })
      });

      const data = await response.json();

      if (data.tenant) {
        // Add new tenant to list
        setTenants([...tenants, data.tenant]);
        // Select the new tenant
        setCurrent(data.tenant.id);
        // Reset form
        setNewTenantName('');
        setShowCreateForm(false);
      }
    } catch (error) {
      console.error('Failed to create tenant:', error);
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="h-9 bg-gray-200 rounded w-48"></div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center space-x-2">
        <select
          value={current || ''}
          onChange={(e) => setCurrent(e.target.value)}
          className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
        >
          <option value="" disabled>
            Select workspace
          </option>
          {tenants.map((tenant) => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.name} ({tenant.role})
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
        </button>
      </div>

      {showCreateForm && (
        <div className="absolute top-full mt-2 right-0 z-10 bg-white rounded-lg shadow-lg p-4 w-64">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Workspace Name
              </label>
              <input
                type="text"
                value={newTenantName}
                onChange={(e) => setNewTenantName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && createTenant()}
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="My Workspace"
                autoFocus
              />
            </div>

            <div className="flex justify-end space-x-2">
              <button
                onClick={() => {
                  setShowCreateForm(false);
                  setNewTenantName('');
                }}
                className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={createTenant}
                disabled={creating || !newTenantName.trim()}
                className="px-3 py-1 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Hook to get current tenant ID
export function useCurrentTenant(): string | null {
  const [tenantId, setTenantId] = useState<string | null>(
    localStorage.getItem('tenantId')
  );

  useEffect(() => {
    const handleTenantChange = (e: CustomEvent) => {
      setTenantId(e.detail);
    };

    window.addEventListener('tenant-changed' as any, handleTenantChange);
    return () => {
      window.removeEventListener('tenant-changed' as any, handleTenantChange);
    };
  }, []);

  return tenantId;
}