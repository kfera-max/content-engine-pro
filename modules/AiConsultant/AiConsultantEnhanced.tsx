import React, { useState } from 'react';
import { BusinessConsultantTab } from './BusinessConsultantTab';
import AiConsultantChat from './AiConsultant';

type TabType = 'chat' | 'business';

const AiConsultantEnhanced: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('chat');

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Tab Header */}
        <div className="bg-gray-800 rounded-t-xl border border-gray-700 border-b-0">
          <div className="flex">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 px-6 py-4 text-center font-semibold transition-colors ${
                activeTab === 'chat'
                  ? 'bg-gray-700 text-blue-400 border-b-2 border-blue-400'
                  : 'text-gray-400 hover:text-white hover:bg-gray-750'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                AI 상담사 채팅
              </div>
              <p className="text-xs text-gray-500 mt-1">실시간 고객 상담 챗봇</p>
            </button>
            
            <button
              onClick={() => setActiveTab('business')}
              className={`flex-1 px-6 py-4 text-center font-semibold transition-colors ${
                activeTab === 'business'
                  ? 'bg-gray-700 text-blue-400 border-b-2 border-blue-400'
                  : 'text-gray-400 hover:text-white hover:bg-gray-750'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                비즈니스 컨설턴트
              </div>
              <p className="text-xs text-gray-500 mt-1">상담 내용 분석 및 비즈니스 솔루션</p>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-gray-800 rounded-b-xl border border-gray-700 border-t-0 p-6">
          {activeTab === 'chat' ? (
            <div className="rounded-lg">
              <AiConsultantChat />
            </div>
          ) : (
            <div>
              <div className="mb-6 text-center">
                <h2 className="text-2xl font-bold text-white mb-2">AI Business Consultant</h2>
                <p className="text-gray-400">
                  고객 상담 내용을 분석하여 문제점 정의, SWOT 분석, 핵심 솔루션, 예상 효과를 제공합니다
                </p>
              </div>
              <BusinessConsultantTab />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiConsultantEnhanced;