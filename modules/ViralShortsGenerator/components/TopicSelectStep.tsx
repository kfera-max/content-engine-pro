import React from 'react';

interface TopicSelectStepProps {
  category: string;
  topics: string[];
  onSelect: (topic: string) => void;
}

const TopicSelectStep: React.FC<TopicSelectStepProps> = ({ category, topics, onSelect }) => {
  return (
    <div>
      <h3 className="text-xl font-bold mb-4">2. 썰 주제 선택</h3>
      <p className="text-sm text-gray-400 mb-3">카테고리: {category}</p>
      <div className="space-y-3">
        {topics.map((topic, i) => (
          <button key={i} onClick={() => onSelect(topic)} className="w-full text-left p-3 bg-gray-700 hover:bg-gray-600 rounded-md transition">
            {i+1}. {topic}
          </button>
        ))}
      </div>
    </div>
  );
};

export default TopicSelectStep;
