import React, { useState, useEffect } from 'react';
import { PromptCategory, UserTier, ActiveApp, LogLevel } from '../../../types';
import { useSettings } from '../../../contexts/SettingsContext';
import { getDatabase, updateDatabase } from '../../../services/notionService';
import { gapiService } from '../../../services/gapiService';

const ALL_MODULES: { id: ActiveApp, name: string }[] = [
    { id: 'content-engine', name: 'Content Engine' },
    { id: 'ai-consultant', name: 'AI Consultant' },
    { id: 'product-manager', name: 'Product Manager' },
    { id: 'youtube-analyzer', name: 'Youtube Analyzer' },
    { id: 'viral-shorts-generator', name: 'Viral Shorts' },
    { id: 'viral-marketing-shorts', name: 'Viral Marketing' },
    { id: 'api-monitoring', name: 'API Monitoring' },
];

type DbKey = 'prompts' | 'aiConsultant' | 'backup' | 'log';
type VerificationStatus = 'idle' | 'loading' | 'success' | 'error';

interface StatusState {
    status: VerificationStatus;
    message: string;
}

const DB_SCHEMAS: Record<DbKey, Record<string, any>> = {
    prompts: {
        Name: { title: {} },
        Description: { rich_text: {} },
        PromptText: { rich_text: {} },
        Category: { select: { options: Object.values(PromptCategory).map(name => ({ name })) } },
    },
    aiConsultant: {
        Name: { title: {} },
        Content: { rich_text: {} },
    },
    backup: {
        Name: { title: {} },
        Content: { rich_text: {} },
    },
    log: {
        Message: { title: {} },
        Level: { select: { options: Object.values(LogLevel).map(name => ({ name })) } },
        Timestamp: { date: {} },
        UserID: { rich_text: {} },
    },
};

const SystemSettingsTab: React.FC = () => {
    const { systemConfig, setSystemConfig, prompts } = useSettings();
    const [verificationStatus, setVerificationStatus] = useState<Record<DbKey, StatusState>>(
        Object.keys(DB_SCHEMAS).reduce((acc, key) => ({ ...acc, [key]: { status: 'idle', message: '' } }), {} as Record<DbKey, StatusState>)
    );
    const [gmailStatus, setGmailStatus] = useState<StatusState>({ status: 'idle', message: '' });
    const [connectedGmailUser, setConnectedGmailUser] = useState<string | null>(null);

    useEffect(() => {
        gapiService.configure({
            googleApiKey: systemConfig.googleApiKey,
            googleClientId: systemConfig.googleClientId
        });
        const user = gapiService.getAuthenticatedUser();
        if (user) setConnectedGmailUser(user.email);
    }, [systemConfig.googleApiKey, systemConfig.googleClientId]);

    const handleConnectGmail = async () => {
        if (!systemConfig.googleApiKey || !systemConfig.googleClientId) {
            setGmailStatus({ status: 'error', message: 'API Key and Client ID are required.' });
            return;
        }
        setGmailStatus({ status: 'loading', message: 'Initializing & authenticating...' });
        try {
            await gapiService.init();
            await gapiService.authenticate();
            const user = gapiService.getAuthenticatedUser();
            setConnectedGmailUser(user?.email || null);
            setGmailStatus({ status: 'success', message: `Successfully connected as ${user?.email}` });
        } catch (error) {
            const msg = error instanceof Error ? error.message : JSON.stringify(error);
            setGmailStatus({ status: 'error', message: `Connection failed: ${msg}` });
            setConnectedGmailUser(null);
        }
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSystemConfig({ ...systemConfig, appLogoUrl: reader.result as string });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSystemConfigChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setSystemConfig({ ...systemConfig, [e.target.name]: e.target.value });
    };

    const handlePermissionChange = (tier: UserTier, moduleId: ActiveApp) => {
        const currentPermissions = systemConfig.permissions[tier] || [];
        const newPermissions = currentPermissions.includes(moduleId)
            ? currentPermissions.filter(id => id !== moduleId)
            : [...currentPermissions, moduleId];
        
        setSystemConfig(prevConfig => ({
            ...prevConfig,
            permissions: {
                ...prevConfig.permissions,
                [tier]: newPermissions,
            }
        }));
    };
    
    const handleVerifyAndConfigure = async (dbKey: DbKey) => {
        const apiKey = systemConfig[`${dbKey}NotionApiKey` as keyof typeof systemConfig] as string;
        const databaseId = systemConfig[`${dbKey}NotionDatabaseId` as keyof typeof systemConfig] as string;

        if (!apiKey || !databaseId) {
            setVerificationStatus(prev => ({ ...prev, [dbKey]: { status: 'error', message: 'API Key and Database ID are required.' } }));
            return;
        }

        setVerificationStatus(prev => ({ ...prev, [dbKey]: { status: 'loading', message: 'Verifying...' } }));

        try {
            const db = await getDatabase(apiKey, databaseId);
            const existingProps = Object.keys(db.properties);
            const requiredSchema = DB_SCHEMAS[dbKey];
            const missingProps = Object.keys(requiredSchema).filter(prop => !existingProps.includes(prop));

            if (missingProps.length > 0) {
                const propsToAdd = missingProps.reduce((acc, prop) => {
                    acc[prop] = requiredSchema[prop];
                    return acc;
                }, {} as Record<string, any>);
                
                setVerificationStatus(prev => ({ ...prev, [dbKey]: { status: 'loading', message: `Adding ${missingProps.length} missing properties...` } }));
                await updateDatabase(apiKey, databaseId, propsToAdd);
                 setVerificationStatus(prev => ({ ...prev, [dbKey]: { status: 'success', message: 'Configuration successful!' } }));
            } else {
                setVerificationStatus(prev => ({ ...prev, [dbKey]: { status: 'success', message: 'Database is correctly configured.' } }));
            }
        } catch (error) {
            const msg = error instanceof Error ? error.message : 'Unknown error';
            setVerificationStatus(prev => ({ ...prev, [dbKey]: { status: 'error', message: `Error: ${msg}` } }));
        }
    };

    const renderPromptSelector = (label: string, name: string, category: PromptCategory, value: string | undefined, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void) => {
        const categoryPrompts = prompts.filter(p => p.category === category);
        return (
          <div>
            <label className="text-sm font-medium text-muted-foreground block mb-1">{label}</label>
            <select name={name} value={value || ''} onChange={onChange} className="w-full bg-secondary border-border rounded-md px-3 py-2 text-sm">
              <option value="">Use System Default</option>
              {categoryPrompts.map(p => <option key={p.id} value={p.id}>{p.description}</option>)}
            </select>
          </div>
        );
    };

    const renderDbSection = (title: string, dbKey: DbKey) => {
        const apiKeyName = `${dbKey}NotionApiKey`;
        const dbIdName = `${dbKey}NotionDatabaseId`;
        const statusState = verificationStatus[dbKey];
        const isLoading = statusState.status === 'loading';

        return (
            <div className="space-y-3 p-3 bg-card/50 rounded-lg border border-border">
                <h4 className="font-semibold text-foreground">{title}</h4>
                <input name={apiKeyName} type="password" value={systemConfig[apiKeyName as keyof typeof systemConfig] as string || ''} onChange={handleSystemConfigChange} placeholder="API Key" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
                <input name={dbIdName} value={systemConfig[dbIdName as keyof typeof systemConfig] as string || ''} onChange={handleSystemConfigChange} placeholder="Database ID" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
                <button
                    onClick={() => handleVerifyAndConfigure(dbKey)}
                    disabled={isLoading}
                    className="w-full px-4 py-2 text-sm bg-secondary hover:bg-muted rounded-md font-semibold disabled:bg-muted"
                >
                    {isLoading ? 'Verifying...' : 'Verify & Configure'}
                </button>
                 {statusState.status !== 'idle' && (
                    <p className={`text-xs mt-1 text-center ${
                        statusState.status === 'success' ? 'text-success' :
                        statusState.status === 'error' ? 'text-destructive' : 'text-muted-foreground'
                    }`}>
                        {statusState.message}
                    </p>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-8">
            <section>
                <h3 className="text-lg font-semibold mb-3 text-yellow-300">Branding</h3>
                <div className="bg-card rounded-lg p-4 space-y-3">
                    <p className="text-sm text-muted-foreground">Set the application-wide logo for all users.</p>
                    <div className="flex items-center space-x-4">
                        {systemConfig.appLogoUrl ? <img src={systemConfig.appLogoUrl} alt="Current Logo" className="h-12 w-auto bg-secondary p-1 rounded-md" /> : <div className="h-12 w-12 bg-secondary rounded-md flex items-center justify-center text-muted-foreground text-xs">No Logo</div>}
                        <input type="file" accept="image/*" onChange={handleLogoUpload} className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-foreground hover:file:bg-blue-700"/>
                    </div>
                </div>
            </section>
            
            <section>
                <h3 className="text-lg font-semibold mb-3 text-yellow-300">Google Cloud & Gmail API Settings</h3>
                <div className="bg-card rounded-lg p-4 space-y-3">
                    <p className="text-sm text-muted-foreground">Configure to enable password reset emails via the admin's Gmail account. Get credentials from Google Cloud Console.</p>
                    <input name="googleApiKey" value={systemConfig.googleApiKey} onChange={handleSystemConfigChange} placeholder="Google API Key" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
                    <input name="googleClientId" value={systemConfig.googleClientId} onChange={handleSystemConfigChange} placeholder="Google OAuth Client ID" className="w-full bg-secondary border-border rounded-md px-3 py-2" />
                    <button onClick={handleConnectGmail} disabled={gmailStatus.status === 'loading'} className="w-full px-4 py-2 text-sm bg-primary hover:bg-primary/90 rounded-md font-semibold disabled:bg-muted">
                        {gmailStatus.status === 'loading' ? 'Connecting...' : 'Connect Google Account'}
                    </button>
                    {connectedGmailUser && <p className="text-xs text-center text-success">Connected as: {connectedGmailUser}</p>}
                    {gmailStatus.status !== 'idle' && (
                        <p className={`text-xs mt-1 text-center ${ gmailStatus.status === 'success' ? 'text-success' : gmailStatus.status === 'error' ? 'text-destructive' : 'text-muted-foreground' }`}>
                            {gmailStatus.message}
                        </p>
                    )}
                </div>
            </section>

            <section>
                <h3 className="text-lg font-semibold mb-3 text-yellow-300">Notion Database Integrations</h3>
                 <p className="text-sm text-muted-foreground mb-4">Enter your Notion API Key and Database ID for each feature, then click 'Verify & Configure' to automatically set up the required database columns.</p>
                <div className="bg-card rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderDbSection("Prompt Management DB", "prompts")}
                    {renderDbSection("AI Consultant Knowledge Base", "aiConsultant")}
                    {renderDbSection("System Backup DB", "backup")}
                    {renderDbSection("Central Log Database", "log")}
                </div>
            </section>
            
            <section>
                <h3 className="text-lg font-semibold mb-3 text-yellow-300">Tier Permissions</h3>
                <div className="bg-card rounded-lg p-4">
                    <p className="text-sm text-muted-foreground mb-4">Control which modules are accessible for each user tier.</p>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead>
                                <tr className="border-b border-border">
                                    <th className="p-2 font-semibold">Module</th>
                                    {Object.values(UserTier).map(tier => (
                                        <th key={tier} className="p-2 font-semibold text-center">{tier}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {ALL_MODULES.map(module => (
                                    <tr key={module.id} className="border-b border-border">
                                        <td className="p-2 font-medium">{module.name}</td>
                                        {Object.values(UserTier).map(tier => (
                                            <td key={tier} className="p-2 text-center">
                                                <input
                                                    type="checkbox"
                                                    className="form-checkbox h-5 w-5 bg-secondary border-border text-primary focus:ring-primary"
                                                    checked={systemConfig.permissions?.[tier]?.includes(module.id) ?? false}
                                                    onChange={() => handlePermissionChange(tier, module.id)}
                                                    disabled={tier === UserTier.SUPER_ADMIN}
                                                />
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
            
            <section>
                <h3 className="text-lg font-semibold mb-3 text-yellow-300">Default Derivative Prompts</h3>
                <div className="bg-card rounded-lg p-4 space-y-4">
                    <p className="text-sm text-muted-foreground">Set the default AI styles for derivative content. Schedules can override these.</p>
                    {renderPromptSelector("Default Blog Post Style", "defaultBlogPromptId", PromptCategory.BLOG, systemConfig.defaultBlogPromptId, handleSystemConfigChange)}
                    {renderPromptSelector("Default Social Media Style", "defaultSocialPromptId", PromptCategory.SOCIAL, systemConfig.defaultSocialPromptId, handleSystemConfigChange)}
                    {renderPromptSelector("Default Shorts Script Style", "defaultShortsPromptId", PromptCategory.SHORTS, systemConfig.defaultShortsPromptId, handleSystemConfigChange)}
                    {renderPromptSelector("Default Image Prompt Style", "defaultImagePromptId", PromptCategory.IMAGE, systemConfig.defaultImagePromptId, handleSystemConfigChange)}
                    {renderPromptSelector("Default Naver Knowledge iN Style", "defaultNaverPromptId", PromptCategory.NAVER, systemConfig.defaultNaverPromptId, handleSystemConfigChange)}
                </div>
            </section>
        </div>
    );
};

export default SystemSettingsTab;