import { useState, useEffect } from 'react';
import { supabase, authenticatedFetch } from '@/lib/supabase';
import { useCurrentTenant } from '@/components/TenantSwitcher';
import { format } from 'date-fns';

interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  html_content: string;
  text_content: string;
  variables: string[];
  category: string;
  created_at: string;
  updated_at: string;
}

interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  template_id: string;
  recipient_list: string[];
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed';
  scheduled_at?: string;
  sent_at?: string;
  stats: {
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
    bounced: number;
  };
}

interface ContactList {
  id: string;
  name: string;
  description: string;
  contacts: {
    email: string;
    name?: string;
    metadata?: any;
  }[];
  created_at: string;
}

export default function Mailing() {
  const [activeTab, setActiveTab] = useState<'campaigns' | 'templates' | 'lists' | 'settings'>('campaigns');
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [contactLists, setContactLists] = useState<ContactList[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createType, setCreateType] = useState<'campaign' | 'template' | 'list'>('campaign');
  const currentTenant = useCurrentTenant();

  // Form states
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    subject: '',
    template_id: '',
    list_id: '',
    schedule_type: 'now' as 'now' | 'scheduled',
    scheduled_at: ''
  });

  const [templateForm, setTemplateForm] = useState({
    name: '',
    subject: '',
    html_content: '',
    text_content: '',
    category: 'transactional'
  });

  const [listForm, setListForm] = useState({
    name: '',
    description: '',
    csv_content: ''
  });

  useEffect(() => {
    if (currentTenant) {
      fetchData();
    }
  }, [currentTenant, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tenant_id: currentTenant!
      });

      if (activeTab === 'campaigns') {
        const response = await authenticatedFetch(`/api/modules/mailing/campaigns?${params}`);
        const data = await response.json();
        if (!data.error) {
          setCampaigns(data.campaigns || []);
        }
      } else if (activeTab === 'templates') {
        const response = await authenticatedFetch(`/api/modules/mailing/templates?${params}`);
        const data = await response.json();
        if (!data.error) {
          setTemplates(data.templates || []);
        }
      } else if (activeTab === 'lists') {
        const response = await authenticatedFetch(`/api/modules/mailing/lists?${params}`);
        const data = await response.json();
        if (!data.error) {
          setContactLists(data.lists || []);
        }
      }
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const createCampaign = async () => {
    try {
      const response = await authenticatedFetch('/api/modules/mailing/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          tenant_id: currentTenant,
          ...campaignForm
        })
      });

      const data = await response.json();
      if (!data.error) {
        setCampaigns([...campaigns, data.campaign]);
        setShowCreateModal(false);
        setCampaignForm({
          name: '',
          subject: '',
          template_id: '',
          list_id: '',
          schedule_type: 'now',
          scheduled_at: ''
        });
      }
    } catch (error) {
      console.error('Create campaign error:', error);
    }
  };

  const createTemplate = async () => {
    try {
      const response = await authenticatedFetch('/api/modules/mailing/templates', {
        method: 'POST',
        body: JSON.stringify({
          tenant_id: currentTenant,
          ...templateForm
        })
      });

      const data = await response.json();
      if (!data.error) {
        setTemplates([...templates, data.template]);
        setShowCreateModal(false);
        setTemplateForm({
          name: '',
          subject: '',
          html_content: '',
          text_content: '',
          category: 'transactional'
        });
      }
    } catch (error) {
      console.error('Create template error:', error);
    }
  };

  const createList = async () => {
    try {
      // Parse CSV content
      const lines = listForm.csv_content.split('\n');
      const contacts = lines
        .filter(line => line.trim())
        .map(line => {
          const [email, name] = line.split(',').map(s => s.trim());
          return { email, name };
        })
        .filter(c => c.email);

      const response = await authenticatedFetch('/api/modules/mailing/lists', {
        method: 'POST',
        body: JSON.stringify({
          tenant_id: currentTenant,
          name: listForm.name,
          description: listForm.description,
          contacts
        })
      });

      const data = await response.json();
      if (!data.error) {
        setContactLists([...contactLists, data.list]);
        setShowCreateModal(false);
        setListForm({
          name: '',
          description: '',
          csv_content: ''
        });
      }
    } catch (error) {
      console.error('Create list error:', error);
    }
  };

  const sendCampaign = async (campaignId: string) => {
    try {
      const response = await authenticatedFetch(`/api/modules/mailing/campaigns/${campaignId}/send`, {
        method: 'POST',
        body: JSON.stringify({
          tenant_id: currentTenant
        })
      });

      const data = await response.json();
      if (!data.error) {
        // Update campaign status
        setCampaigns(campaigns.map(c =>
          c.id === campaignId ? { ...c, status: 'sending' } : c
        ));
      }
    } catch (error) {
      console.error('Send campaign error:', error);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Email Marketing</h1>
            <p className="text-gray-600 mt-1">Manage email campaigns, templates, and contact lists</p>
          </div>
          <button
            onClick={() => {
              setCreateType(activeTab === 'campaigns' ? 'campaign' : activeTab === 'templates' ? 'template' : 'list');
              setShowCreateModal(true);
            }}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Create {activeTab === 'campaigns' ? 'Campaign' : activeTab === 'templates' ? 'Template' : 'List'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('campaigns')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'campaigns'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Campaigns
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'templates'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Templates
          </button>
          <button
            onClick={() => setActiveTab('lists')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'lists'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Contact Lists
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'settings'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Settings
          </button>
        </nav>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      ) : (
        <>
          {activeTab === 'campaigns' && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              {campaigns.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  No campaigns yet. Create your first campaign to get started.
                </div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Campaign
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Recipients
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Open Rate
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Click Rate
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {campaigns.map((campaign) => (
                      <tr key={campaign.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{campaign.name}</div>
                            <div className="text-sm text-gray-500">{campaign.subject}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            campaign.status === 'sent' ? 'bg-green-100 text-green-800' :
                            campaign.status === 'sending' ? 'bg-blue-100 text-blue-800' :
                            campaign.status === 'scheduled' ? 'bg-yellow-100 text-yellow-800' :
                            campaign.status === 'failed' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {campaign.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {campaign.stats.sent}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {campaign.stats.sent > 0
                            ? `${((campaign.stats.opened / campaign.stats.sent) * 100).toFixed(1)}%`
                            : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {campaign.stats.sent > 0
                            ? `${((campaign.stats.clicked / campaign.stats.sent) * 100).toFixed(1)}%`
                            : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {campaign.status === 'draft' && (
                            <button
                              onClick={() => sendCampaign(campaign.id)}
                              className="text-indigo-600 hover:text-indigo-900"
                            >
                              Send
                            </button>
                          )}
                          {campaign.status === 'sent' && (
                            <button className="text-gray-600 hover:text-gray-900">
                              View Report
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.length === 0 ? (
                <div className="col-span-full p-8 text-center text-gray-500 bg-white rounded-lg border border-gray-200">
                  No templates yet. Create your first email template to get started.
                </div>
              ) : (
                templates.map((template) => (
                  <div key={template.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <div className="mb-2">
                      <h3 className="text-lg font-medium text-gray-900">{template.name}</h3>
                      <p className="text-sm text-gray-500">{template.category}</p>
                    </div>
                    <div className="mb-4">
                      <p className="text-sm text-gray-700 line-clamp-2">{template.subject}</p>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">
                        {format(new Date(template.created_at), 'MMM d, yyyy')}
                      </span>
                      <div className="flex space-x-2">
                        <button className="text-sm text-indigo-600 hover:text-indigo-900">
                          Edit
                        </button>
                        <button className="text-sm text-indigo-600 hover:text-indigo-900">
                          Preview
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'lists' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {contactLists.length === 0 ? (
                <div className="col-span-full p-8 text-center text-gray-500 bg-white rounded-lg border border-gray-200">
                  No contact lists yet. Import your contacts to get started.
                </div>
              ) : (
                contactLists.map((list) => (
                  <div key={list.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <div className="mb-2">
                      <h3 className="text-lg font-medium text-gray-900">{list.name}</h3>
                      <p className="text-sm text-gray-500">{list.description}</p>
                    </div>
                    <div className="mb-4">
                      <p className="text-2xl font-semibold text-gray-900">
                        {list.contacts.length}
                      </p>
                      <p className="text-sm text-gray-500">contacts</p>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">
                        {format(new Date(list.created_at), 'MMM d, yyyy')}
                      </span>
                      <div className="flex space-x-2">
                        <button className="text-sm text-indigo-600 hover:text-indigo-900">
                          Manage
                        </button>
                        <button className="text-sm text-indigo-600 hover:text-indigo-900">
                          Export
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Email Settings</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    From Name
                  </label>
                  <input
                    type="text"
                    placeholder="Your Company Name"
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    From Email
                  </label>
                  <input
                    type="email"
                    placeholder="noreply@example.com"
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Reply-To Email
                  </label>
                  <input
                    type="email"
                    placeholder="support@example.com"
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Resend API Key
                  </label>
                  <input
                    type="password"
                    placeholder="re_..."
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Get your API key from{' '}
                    <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-500">
                      resend.com
                    </a>
                  </p>
                </div>

                <div className="pt-4">
                  <button className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                    Save Settings
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Create {createType === 'campaign' ? 'Campaign' : createType === 'template' ? 'Template' : 'Contact List'}
                </h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {createType === 'campaign' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Campaign Name</label>
                    <input
                      type="text"
                      value={campaignForm.name}
                      onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Subject Line</label>
                    <input
                      type="text"
                      value={campaignForm.subject}
                      onChange={(e) => setCampaignForm({ ...campaignForm, subject: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Template</label>
                    <select
                      value={campaignForm.template_id}
                      onChange={(e) => setCampaignForm({ ...campaignForm, template_id: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    >
                      <option value="">Select a template</option>
                      {templates.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Contact List</label>
                    <select
                      value={campaignForm.list_id}
                      onChange={(e) => setCampaignForm({ ...campaignForm, list_id: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    >
                      <option value="">Select a list</option>
                      {contactLists.map(l => (
                        <option key={l.id} value={l.id}>{l.name} ({l.contacts.length} contacts)</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <button
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={createCampaign}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                    >
                      Create Campaign
                    </button>
                  </div>
                </div>
              )}

              {createType === 'template' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Template Name</label>
                    <input
                      type="text"
                      value={templateForm.name}
                      onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Subject Line</label>
                    <input
                      type="text"
                      value={templateForm.subject}
                      onChange={(e) => setTemplateForm({ ...templateForm, subject: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">HTML Content</label>
                    <textarea
                      value={templateForm.html_content}
                      onChange={(e) => setTemplateForm({ ...templateForm, html_content: e.target.value })}
                      rows={10}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="<html>...</html>"
                    />
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <button
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={createTemplate}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                    >
                      Create Template
                    </button>
                  </div>
                </div>
              )}

              {createType === 'list' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">List Name</label>
                    <input
                      type="text"
                      value={listForm.name}
                      onChange={(e) => setListForm({ ...listForm, name: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Description</label>
                    <input
                      type="text"
                      value={listForm.description}
                      onChange={(e) => setListForm({ ...listForm, description: e.target.value })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Import Contacts (CSV: email,name)
                    </label>
                    <textarea
                      value={listForm.csv_content}
                      onChange={(e) => setListForm({ ...listForm, csv_content: e.target.value })}
                      rows={10}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      placeholder="john@example.com,John Doe&#10;jane@example.com,Jane Smith"
                    />
                  </div>
                  <div className="flex justify-end space-x-2 pt-4">
                    <button
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={createList}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                    >
                      Create List
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}