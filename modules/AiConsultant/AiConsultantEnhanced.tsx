import React, { useState } from 'react';
import AiConsultant from './AiConsultant'; // The original chat component
import BusinessConsultantTab from './BusinessConsultantTab';
import EnterpriseAnalytics from './EnterpriseAnalytics';

type Tab = 'general' | 'business' | 'analytics';

const AiConsultantEnhanced: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('analytics');

    const TabButton: React.FC<{ tabId: Tab; children: React.ReactNode }> = ({ tabId, children }) => (
        <button
            onClick={() => setActiveTab(tabId)}
            className={`px-4 py-2 text-sm font-semibold rounded-t-lg transition-colors border-b-2 ${
                activeTab === tabId
                    ? 'text-primary border-primary'
                    : 'text-muted-foreground border-transparent hover:text-foreground hover:border-border'
            }`}
        >
            {children}
        </button>
    );

    return (
        <div className="flex flex-col h-full">
            <div className="flex border-b border-border">
                <TabButton tabId="analytics">🎯 Enterprise Analytics</TabButton>
                <TabButton tabId="general">💬 General Consultation</TabButton>
                <TabButton tabId="business">📊 Business Analysis</TabButton>
            </div>
            <div className="flex-grow overflow-hidden">
                {activeTab === 'analytics' && <EnterpriseAnalytics />}
                {activeTab === 'general' && <AiConsultant />}
                {activeTab === 'business' && <BusinessConsultantTab />}
            </div>
        </div>
    );
};

export default AiConsultantEnhanced;
