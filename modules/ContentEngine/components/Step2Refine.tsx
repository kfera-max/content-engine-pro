import React from 'react';
import type { Prompt } from '../../../types';
import { PromptCategory } from '../../../types';
import { PlusIcon } from '../../../components/icons/PlusIcon';

interface Step2RefineProps {
  topic: string;
  keywords: string;
  setKeywords: (keywords: string) => void;
  selectedPromptId: string;
  setSelectedPromptId: (id: string) => void;
  prompts: Prompt[];
  onBack: () => void;
  onNext: () => void;
  enableScheduling: boolean;
  isLoading: boolean;
}

const Step2Refine: React.FC<Step2RefineProps> = ({
  topic, keywords, setKeywords, selectedPromptId, setSelectedPromptId, prompts,
  onBack, onNext, enableScheduling, isLoading
}) => {
  const blogPrompts = prompts.filter(p => p.category === PromptCategory.BLOG);

  return (
    <div>
      <h3 className="text-xl font-bold text-center mb-4">Step 2: Refine Style & Keywords</h3>
      <p className="text-center text-gray-400 mb-4">Topic: <span className="font-semibold text-white">{topic}</span></p>
      <div className="space-y-4 max-w-lg mx-auto">
        <div>
          <label htmlFor="style" className="field-label">Writing Style (for Blog)</label>
          <select id="style" value={selectedPromptId} onChange={(e) => setSelectedPromptId(e.target.value)}
            className="field">
            {blogPrompts.map((prompt) => (<option key={prompt.id} value={prompt.id}>{prompt.description}</option>))}
          </select>
        </div>
        <div>
          <label htmlFor="keywords" className="field-label">Optional Keywords</label>
          <input id="keywords" type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)}
            placeholder="e.g., 'LSI 키워드', '검색 의도'"
            className="field"
          />
        </div>
        <div className="flex justify-between pt-4">
          <button onClick={onBack} className="btn btn-ghost">Back</button>
          <button onClick={onNext} className="btn btn-primary inline-flex items-center">
             {enableScheduling ? 'Next' : (
                 <>
                     <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
                     {isLoading ? 'Generating...' : 'Generate Now'}
                 </>
             )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Step2Refine;
