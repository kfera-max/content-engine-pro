
import React, { useState } from 'react';
import { generateTopicIdeas, generateDerivedTrendingTopics } from '../../../services/geminiService';
import { Spinner } from '../../../components/Spinner';
import { RefreshIcon } from '../../../components/icons/RefreshIcon';
import { ChevronDownIcon } from '../../../components/icons/ChevronDownIcon';
import { MEDICAL_AESTHETICS_EVERGREEN_TOPICS } from '../constants/evergreenTopics';

interface Step1TopicsProps {
  topic: string;
  setTopic: (topic: string) => void;
  onTopicSelect: (topic: string) => void;
  onManualSubmit: () => void;
}

type SectionKey = 'evergreen' | 'medical_trending' | 'general_trending' | 'medical_recommended' | 'popular_recommended';

const TopicButton: React.FC<{ topic: string, onClick: (topic: string) => void }> = ({ topic, onClick }) => (
  <button
    onClick={() => onClick(topic)}
    className="w-full text-left p-2 rounded-md bg-secondary hover:bg-secondary/80 transition text-sm"
  >
    {topic}
  </button>
);

const CollapsibleTopicSection: React.FC<{
  title: string;
  topics: string[];
  isLoading: boolean;
  isLoaded: boolean;
  onToggle: () => void;
  onRefresh?: () => void;
  onSelectTopic: (topic: string) => void;
}> = ({ title, topics, isLoading, isLoaded, onToggle, onRefresh, onSelectTopic }) => {
  const [isCollapsed, setIsCollapsed] = useState(true);

  const handleToggle = () => {
    setIsCollapsed(!isCollapsed);
    onToggle();
  };

  return (
    <div className="border border-border rounded-lg">
      <div className="flex justify-between items-center p-3 cursor-pointer" onClick={handleToggle}>
        <h4 className="font-semibold text-gray-200">{title}</h4>
        <div className="flex items-center space-x-3">
          {onRefresh && (
            <button onClick={(e) => { e.stopPropagation(); onRefresh(); }} disabled={isLoading} aria-label={`Refresh ${title}`} className="text-muted-foreground hover:text-foreground transition-colors disabled:text-gray-600 disabled:cursor-wait">
              {isLoading ? <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div> : <RefreshIcon className="h-5 w-5" />}
            </button>
          )}
          <ChevronDownIcon className={`h-5 w-5 transition-transform duration-300 ${!isCollapsed ? 'rotate-180' : ''}`} />
        </div>
      </div>
      {!isCollapsed && (
        <div className="p-3 border-t border-border bg-gray-900/50">
          <div className="h-64 overflow-y-auto pr-2 space-y-2">
            {isLoading ? (
              <div className="flex justify-center items-center h-full">
                <Spinner />
              </div>
            ) : isLoaded ? (
              topics.map((item, index) => <TopicButton key={index} topic={item} onClick={onSelectTopic} />)
            ) : (
              <p className="text-center text-gray-500">Expand to load topics.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};


const Step1Topics: React.FC<Step1TopicsProps> = ({ topic, setTopic, onTopicSelect, onManualSubmit }) => {
  const [topics, setTopics] = useState<Record<SectionKey, string[]>>({
    evergreen: MEDICAL_AESTHETICS_EVERGREEN_TOPICS,
    medical_trending: [],
    general_trending: [],
    medical_recommended: [],
    popular_recommended: [],
  });
  const [loadingState, setLoadingState] = useState<Record<SectionKey, boolean>>({
    evergreen: false, medical_trending: false, general_trending: false, medical_recommended: false, popular_recommended: false
  });
  const [loadedState, setLoadedState] = useState<Record<SectionKey, boolean>>({
    evergreen: true, medical_trending: false, general_trending: false, medical_recommended: false, popular_recommended: false
  });
  const [error, setError] = useState<string | null>(null);

  const medicalAestheticsCategories = ['쁘띠 시술', '레이저 시술', '성형 수술'];
  const popularCategories = ['디지털 마케팅', 'AI 기술', '건강 및 피트니스'];


  const fetchTopics = async (key: SectionKey) => {
    if (loadedState[key] && key !== 'evergreen') return; // Don't refetch on toggle, use refresh button

    setLoadingState(prev => ({ ...prev, [key]: true }));
    setError(null);
    try {
      let result: string[] = [];
      if (key === 'medical_trending') {
        result = await generateDerivedTrendingTopics(10, '미용의료');
      } else if (key === 'general_trending') {
        result = await generateDerivedTrendingTopics(10);
      } else if (key === 'medical_recommended') {
        const ideas = await generateTopicIdeas(medicalAestheticsCategories);
        result = Object.values(ideas).flat();
      } else if (key === 'popular_recommended') {
        const ideas = await generateTopicIdeas(popularCategories);
        result = Object.values(ideas).flat();
      }
      setTopics(prev => ({ ...prev, [key]: result }));
      setLoadedState(prev => ({ ...prev, [key]: true }));
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unknown error occurred";
      setError(`Failed to load topics for this section. Please check your API key and try again. Error: ${message}`);
    } finally {
      setLoadingState(prev => ({ ...prev, [key]: false }));
    }
  };

  return (
    <div>
      <h3 className="text-xl font-bold text-center mb-4">Step 1: Choose or Enter a Topic</h3>
      
      <form onSubmit={(e) => { e.preventDefault(); if (topic) onManualSubmit(); }} className="flex gap-2 max-w-2xl mx-auto mb-10">
        <input 
          id="topic-manual" 
          type="text" 
          value={topic} 
          onChange={(e) => setTopic(e.target.value)} 
          placeholder="e.g., '최신 SEO 트렌드'" 
          className="flex-grow bg-secondary border border-border rounded-md px-4 py-2 text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary" 
        />
        <button 
          type="submit" 
          disabled={!topic} 
          className="px-4 py-2 bg-primary rounded-md text-foreground font-semibold hover:bg-primary/90 disabled:bg-gray-500"
        >
          Next
        </button>
      </form>

      <div className="max-w-4xl mx-auto">
        <p className="text-center text-muted-foreground mb-4">Or, get topic ideas from our AI engine</p>
        
        {error && (
            <div className="my-4 p-3 bg-red-900/50 border border-red-700 text-red-300 rounded-lg text-sm">
                <p className="font-bold mb-1">Topic Generation Failed</p>
                <p>{error}</p>
            </div>
        )}

        <div className="space-y-4">
          <CollapsibleTopicSection
            title="미용의료 에버그린 토픽 (100선)"
            topics={topics.evergreen}
            isLoading={loadingState.evergreen}
            isLoaded={loadedState.evergreen}
            onToggle={() => {}} // No API call needed
            onSelectTopic={onTopicSelect}
          />

          <CollapsibleTopicSection
            title="미용의료 트렌드 토픽 (실시간)"
            topics={topics.medical_trending}
            isLoading={loadingState.medical_trending}
            isLoaded={loadedState.medical_trending}
            onToggle={() => fetchTopics('medical_trending')}
            onRefresh={() => fetchTopics('medical_trending')}
            onSelectTopic={onTopicSelect}
          />
          
          <CollapsibleTopicSection
            title="전체 분야 트렌드 토픽 (실시간)"
            topics={topics.general_trending}
            isLoading={loadingState.general_trending}
            isLoaded={loadedState.general_trending}
            onToggle={() => fetchTopics('general_trending')}
            onRefresh={() => fetchTopics('general_trending')}
            onSelectTopic={onTopicSelect}
          />

          <CollapsibleTopicSection
            title="미용의료 카테고리별 AI 추천"
            topics={topics.medical_recommended}
            isLoading={loadingState.medical_recommended}
            isLoaded={loadedState.medical_recommended}
            onToggle={() => fetchTopics('medical_recommended')}
            onRefresh={() => fetchTopics('medical_recommended')}
            onSelectTopic={onTopicSelect}
          />

          <CollapsibleTopicSection
            title="인기 카테고리별 AI 추천"
            topics={topics.popular_recommended}
            isLoading={loadingState.popular_recommended}
            isLoaded={loadedState.popular_recommended}
            onToggle={() => fetchTopics('popular_recommended')}
            onRefresh={() => fetchTopics('popular_recommended')}
            onSelectTopic={onTopicSelect}
          />
        </div>
      </div>
    </div>
  );
};

export default Step1Topics;
