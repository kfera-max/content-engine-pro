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
      <p className="text-center text-muted-foreground mb-4">Topic: <span className="font-semibold text-foreground">{topic}</span></p>
      <div className="space-y-4 max-w-lg mx-auto">
        <div>
          <label htmlFor="style" className="block text-sm font-medium text-muted-foreground mb-1">Writing Style (for Blog)</label>
          <select id="style" value={selectedPromptId} onChange={(e) => setSelectedPromptId(e.target.value)}
            className="w-full bg-secondary border border-border rounded-md px-4 py-2 text-foreground focus:ring-2 focus:ring-primary">
            {blogPrompts.map((prompt) => (<option key={prompt.id} value={prompt.id}>{prompt.description}</option>))}
          </select>
        </div>
        <div>
          <label htmlFor="keywords" className="block text-sm font-medium text-muted-foreground mb-1">Optional Keywords</label>
          <input id="keywords" type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)}
            placeholder="e.g., 'LSI 키워드', '검색 의도'"
            className="w-full bg-secondary border border-border rounded-md px-4 py-2 text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="flex justify-between pt-4">
          <button onClick={onBack} className="px-4 py-2 bg-secondary rounded-md hover:bg-secondary/80">Back</button>
          <button onClick={onNext} className="px-6 py-2 bg-primary rounded-md hover:bg-primary/90 inline-flex items-center">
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
