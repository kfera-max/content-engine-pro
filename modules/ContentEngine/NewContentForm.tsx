import React, { useState } from 'react';
import type { User, Prompt } from '../../types';
import Step1Topics from './components/Step1Topics';
import Step2Refine from './components/Step2Refine';
import Step3Schedule from './components/Step3Schedule';

interface NewContentFormProps {
  onGenerate: (topic: string, keywords: string, prompt: Prompt | undefined, scheduleTime: string | undefined, userId: string, interactivePrompt?: string) => Promise<void>;
  isLoading: boolean;
  enableScheduling: boolean;
  currentUser: User;
  prompts: Prompt[];
}

const StepIndicator: React.FC<{ current: number; total: number; }> = ({ current, total }) => (
    <div className="flex justify-center items-center space-x-2 mb-4">
        {Array.from({ length: total }).map((_, i) => (
            <React.Fragment key={i}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${i + 1 <= current ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-400'}`}>
                    {i + 1}
                </div>
                {i < total - 1 && <div className="w-12 h-1 bg-gray-700"></div>}
            </React.Fragment>
        ))}
    </div>
);

export const NewContentForm: React.FC<NewContentFormProps> = ({ onGenerate, isLoading, enableScheduling, currentUser, prompts }) => {
  const [step, setStep] = useState(1);
  const [topic, setTopic] = useState('');
  const [keywords, setKeywords] = useState('');
  const [interactivePrompt, setInteractivePrompt] = useState('');
  const [selectedPromptId, setSelectedPromptId] = useState<string>(prompts.find(p => p.category === 'Blog Post')?.id || '');

  const totalSteps = enableScheduling ? 3 : 2;

  const getSelectedPrompt = () => prompts.find(p => p.id === selectedPromptId);

  const resetForm = () => {
    setStep(1);
    setTopic('');
    setKeywords('');
    setInteractivePrompt('');
    setSelectedPromptId(prompts.find(p => p.category === 'Blog Post')?.id || '');
  };

  const handleGenerateNow = async () => {
    await onGenerate(topic, keywords, getSelectedPrompt(), undefined, currentUser.id, interactivePrompt);
    resetForm();
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <Step1Topics
            topic={topic}
            setTopic={setTopic}
            onTopicSelect={(selectedTopic) => {
              setTopic(selectedTopic);
              setStep(2);
            }}
            onManualSubmit={() => setStep(2)}
          />
        );
      case 2:
        return (
          <Step2Refine
            topic={topic}
            keywords={keywords}
            setKeywords={setKeywords}
            interactivePrompt={interactivePrompt}
            setInteractivePrompt={setInteractivePrompt}
            selectedPromptId={selectedPromptId}
            setSelectedPromptId={setSelectedPromptId}
            prompts={prompts}
            onBack={() => setStep(1)}
            onNext={() => {
              if (enableScheduling) {
                setStep(3);
              } else {
                handleGenerateNow();
              }
            }}
            enableScheduling={enableScheduling}
            isLoading={isLoading}
          />
        );
      case 3:
        return (
          <Step3Schedule
            isLoading={isLoading}
            onGenerateNow={handleGenerateNow}
            onSchedule={(scheduleTime) => {
              onGenerate(topic, keywords, getSelectedPrompt(), scheduleTime, currentUser.id, interactivePrompt).then(() => resetForm());
            }}
            onBack={() => setStep(2)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="mb-8 p-6 bg-gray-800 border border-gray-700 rounded-xl shadow-lg">
      <h2 className="text-2xl font-bold mb-2 text-center">Create New Content Package</h2>
      <p className="text-center text-gray-400 mb-6">Follow the steps to generate your multi-platform content.</p>
      <StepIndicator current={step} total={totalSteps} />
      <div className="mt-6">
        {renderStep()}
      </div>
    </div>
  );
};
