import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Prompt, PromptCategory } from '../../../types';
import { useSettings } from '../../../contexts/SettingsContext';
import { EditIcon } from '../../icons/EditIcon';
import { TrashIcon } from '../../icons/TrashIcon';
import { queryDatabase, findOrCreatePageByTitle } from '../../../services/notionService';
import { logService } from '../../../services/logService';
import { LogLevel } from '../../../types';
import { useAuth } from '../../../contexts/AuthContext';
import { useDebouncedCallback } from '../../../hooks/useDebounce';

const emptyPromptForm: Omit<Prompt, 'id'> = { name: '', description: '', promptText: '', category: PromptCategory.BLOG };

// Helper to convert Notion page to Prompt object
const notionPageToPrompt = (page: any): Prompt | null => {
    try {
        return {
            id: page.id, // Use Notion Page ID as the prompt ID
            name: page.properties.Name?.title?.[0]?.text?.content || '',
            description: page.properties.Description?.rich_text?.[0]?.text?.content || '',
            promptText: page.properties.PromptText?.rich_text?.[0]?.text?.content || '',
            category: (page.properties.Category?.select?.name as PromptCategory) || PromptCategory.BLOG,
        };
    } catch (e) {
        console.error("Failed to parse Notion page to prompt:", page, e);
        return null;
    }
};

// Helper to convert Prompt object to Notion properties
const promptToNotionProperties = (prompt: Omit<Prompt, 'id'>) => ({
    Description: { rich_text: [{ text: { content: prompt.description } }] },
    PromptText: { rich_text: [{ text: { content: prompt.promptText } }] },
    Category: { select: { name: prompt.category } },
});


const PromptManagementTab: React.FC = () => {
    const { currentUser } = useAuth();
    const { prompts, setPrompts, systemConfig } = useSettings();
    const { promptsNotionApiKey, promptsNotionDatabaseId } = systemConfig;

    const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);
    const [promptForm, setPromptForm] = useState(emptyPromptForm);
    const [activePromptCategory, setActivePromptCategory] = useState<PromptCategory>(PromptCategory.BLOG);
    const [isSyncing, setIsSyncing] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
    const [isAutoSaving, setIsAutoSaving] = useState(false);
    const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

    const isNotionConfigured = promptsNotionApiKey && promptsNotionDatabaseId;

    const resetPromptForm = () => {
        setEditingPrompt(null);
        setPromptForm({...emptyPromptForm, category: activePromptCategory});
    };
  
    useEffect(resetPromptForm, [activePromptCategory]);
    
    const showMessage = (type: 'success' | 'error', text: string) => {
        setStatusMessage({ type, text });
        setTimeout(() => setStatusMessage(null), 3000);
    };

    // Auto-save function for edited prompts
    const autoSavePrompt = useCallback(async (prompt: Omit<Prompt, 'id'>) => {
        if (!isNotionConfigured || !editingPrompt) return;
        
        setIsAutoSaving(true);
        try {
            const properties = promptToNotionProperties(prompt);
            await findOrCreatePageByTitle(promptsNotionApiKey, promptsNotionDatabaseId, prompt.name, properties, 'Name');
            showMessage('success', 'Auto-saved to Notion');
        } catch (error) {
            console.error('Auto-save failed:', error);
            // Don't show error message for auto-save failures to avoid spam
        } finally {
            setIsAutoSaving(false);
        }
    }, [isNotionConfigured, editingPrompt, promptsNotionApiKey, promptsNotionDatabaseId]);

    // Debounced auto-save callback
    const debouncedAutoSave = useDebouncedCallback(autoSavePrompt, 2000);

    const handleSyncFromNotion = async () => {
        if (!isNotionConfigured) {
            showMessage('error', 'Notion configuration is missing. Please configure in System Settings.');
            return;
        }
        
        setIsSyncing(true);
        setStatusMessage(null);
        try {
            console.log('Starting sync from Notion...');
            const results = await queryDatabase(promptsNotionApiKey, promptsNotionDatabaseId);
            const syncedPrompts = results.map(notionPageToPrompt).filter((p): p is Prompt => p !== null);
            
            if (syncedPrompts.length === 0) {
                showMessage('success', 'No prompts found in Notion database.');
            } else {
                setPrompts(syncedPrompts);
                showMessage('success', `Successfully synced ${syncedPrompts.length} prompts from Notion.`);
            }
            
            logService.log(LogLevel.INFO, `Prompts synced from Notion: ${syncedPrompts.length} items`, { userId: currentUser?.id });
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Unknown error';
            console.error('Notion sync error:', error);
            showMessage('error', `Sync failed: ${msg}`);
            logService.log(LogLevel.ERROR, `Notion prompt sync failed: ${msg}`, { userId: currentUser?.id });
        } finally {
            setIsSyncing(false);
        }
    };
  
    const handlePromptFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const updatedForm = { ...promptForm, [name]: value as PromptCategory };
        setPromptForm(updatedForm);
        
        // Trigger auto-save if editing an existing prompt and Notion is configured
        if (editingPrompt && isNotionConfigured) {
            // Update local state immediately for responsiveness
            setPrompts(prompts.map(p => p.id === editingPrompt.id ? { ...editingPrompt, ...updatedForm } : p));
            // Trigger debounced auto-save to Notion
            debouncedAutoSave(updatedForm);
        }
    };

    const handlePromptSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Validate form fields
        if (!promptForm.name.trim() || !promptForm.description.trim() || !promptForm.promptText.trim()) {
            showMessage('error', 'Please fill in all required fields.');
            return;
        }
        
        // Optimistic UI update for local storage
        let tempId: string | undefined;
        if (editingPrompt) {
            setPrompts(prompts.map(p => p.id === editingPrompt.id ? { ...editingPrompt, ...promptForm } : p));
        } else {
            tempId = `prompt-${Date.now()}`;
            const newPrompt: Prompt = { id: tempId, ...promptForm };
            setPrompts([...prompts, newPrompt]);
        }
        
        // Sync change to Notion if configured
        if (isNotionConfigured) {
            try {
                showMessage('success', 'Saving prompt to Notion...');
                const properties = promptToNotionProperties(promptForm);
                await findOrCreatePageByTitle(promptsNotionApiKey, promptsNotionDatabaseId, promptForm.name, properties, 'Name');
                showMessage('success', `Prompt '${promptForm.name}' saved to Notion successfully.`);
                
                // Re-sync from notion to get the canonical Notion ID
                setTimeout(() => {
                    handleSyncFromNotion();
                }, 1000); // Small delay to ensure Notion has processed the update
            } catch(error) {
                const msg = error instanceof Error ? error.message : 'Unknown error';
                console.error('Notion save error:', error);
                showMessage('error', `Failed to save to Notion: ${msg}`);
                
                // If save to Notion failed and it's a new prompt, keep it in local storage
                if (!editingPrompt) {
                    showMessage('error', 'Prompt saved locally only. Check your Notion configuration.');
                }
            }
        } else {
            showMessage('success', 'Prompt saved locally.');
        }
        
        resetPromptForm();
    };

    const handleEditPrompt = (prompt: Prompt) => {
        setActivePromptCategory(prompt.category);
        setEditingPrompt(prompt);
        setPromptForm(prompt);
    };

    const handleDeletePrompt = (id: string) => {
        // Deleting from Notion is complex (requires archiving page). For this app, we'll just remove from local state.
        // A more robust solution would archive the page on Notion and then re-sync.
        setPrompts(prompts.filter(p => p.id !== id));
        showMessage('success', 'Prompt removed locally. Sync with Notion to see Notion-side state.');
    };
  
    return (
        <section>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-semibold text-yellow-300">Prompt Management</h3>
               <button 
                  onClick={handleSyncFromNotion} 
                  disabled={!isNotionConfigured || isSyncing}
                  className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 rounded-md font-semibold disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center"
                >
                  {isSyncing ? 'Syncing...' : 'Sync with Notion'}
               </button>
            </div>
            <p className="text-sm text-gray-400 mb-4">Manage the core AI writing style prompts. Prompts can be persisted and versioned in a Notion database.</p>
            {!isNotionConfigured && (
                <div className="p-3 bg-yellow-900/50 border border-yellow-700 text-yellow-300 rounded-lg text-sm mb-4">
                  Notion integration is not configured. Prompts will only be saved in local browser storage. Configure in 'System Settings' to enable persistence.
                </div>
            )}
            {isAutoSaving && (
                <div className="text-sm text-blue-400 mb-2">
                    Auto-saving to Notion...
                </div>
            )}
             {statusMessage && (
                <p className={`text-sm mb-4 ${statusMessage.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>{statusMessage.text}</p>
            )}
            <div className="lg:flex lg:space-x-6">
                <div className="lg:w-1/3 bg-gray-800 rounded-lg p-4 mb-6 lg:mb-0">
                    <h4 className="font-semibold mb-3">{editingPrompt ? 'Edit Prompt' : 'Create New Prompt'}</h4>
                    <form onSubmit={handlePromptSubmit} className="space-y-3">
                        <div>
                            <label className="text-sm font-medium text-gray-400 block mb-1">Category</label>
                            <select name="category" value={promptForm.category} onChange={handlePromptFormChange} className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" required>
                                {Object.values(PromptCategory).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                        <input name="description" value={promptForm.description} onChange={handlePromptFormChange} placeholder="Description (e.g., Expert Reviewer)" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" required />
                        <input name="name" value={promptForm.name} onChange={handlePromptFormChange} placeholder="Name (e.g., expert_reviewer, used as Notion Title)" className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2" required />
                        <textarea name="promptText" value={promptForm.promptText} onChange={handlePromptFormChange} placeholder="Enter the full prompt text here..." className="w-full bg-gray-700 border-gray-600 rounded-md px-3 py-2 h-40" required />
                        <div className="flex space-x-2 pt-2">
                            <button type="submit" className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md font-semibold">{editingPrompt ? 'Update' : 'Create'}</button>
                            {editingPrompt && <button type="button" onClick={resetPromptForm} className="px-4 py-2 bg-gray-600 hover:bg-gray-500 rounded-md">Cancel</button>}
                        </div>
                    </form>
                </div>
                <div className="lg:w-2/3">
                    <div className="flex space-x-1 border-b border-gray-700 mb-4">
                        {Object.values(PromptCategory).map(cat => (
                            <button key={cat} onClick={() => setActivePromptCategory(cat)} className={`px-3 py-2 text-sm font-medium rounded-t-md ${activePromptCategory === cat ? 'bg-gray-800 text-white' : 'text-gray-400 hover:bg-gray-700/50'}`}>
                                {cat}
                            </button>
                        ))}
                    </div>
                    <div className="space-y-2 bg-gray-800 rounded-lg p-4">
                        {prompts.filter(p => p.category === activePromptCategory).map(p => (
                            <div key={p.id} className="flex items-center justify-between bg-gray-700 p-2 rounded-md">
                                <div>
                                    <span className="font-semibold">{p.description}</span>
                                    <span className="text-gray-400 ml-2 text-sm font-mono">{p.name}</span>
                                </div>
                                <div className="space-x-2">
                                    <button onClick={() => handleEditPrompt(p)} className="p-1 text-gray-400 hover:text-white"><EditIcon className="h-4 w-4"/></button>
                                    <button onClick={() => handleDeletePrompt(p.id)} className="p-1 text-gray-400 hover:text-red-400"><TrashIcon className="h-4 w-4"/></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default PromptManagementTab;