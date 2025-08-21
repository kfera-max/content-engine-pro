import React, { useState } from 'react';
import { generateImage } from '../../services/geminiService';
import { Spinner } from '../../components/Spinner';
import { FilmIcon } from '../../components/icons/FilmIcon';
import type { ViralShortsData } from '../../types';
import CategorySelectStep from './components/CategorySelectStep';
import TopicSelectStep from './components/TopicSelectStep';
import SettingsStep from './components/SettingsStep';
import ScriptDisplayStep from './components/ScriptDisplayStep';
import FinalResultDisplay from './components/FinalResultDisplay';

type Step = 'idle' | 'category_select' | 'topic_select' | 'settings_select' | 'script_display' | 'generating_images' | 'complete';

const ViralShortsGenerator: React.FC = () => {
  const [step, setStep] = useState<Step>('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [settings, setSettings] = useState({ sceneCount: 5, imageStyle: '한국 웹툰', aspectRatio: '9:16 쇼츠용' });
  const [scriptData, setScriptData] = useState<ViralShortsData | null>(null);
  
  const handleGenerateAllImages = async () => {
    if (!scriptData) return;
    
    setStep('generating_images');
    
    const imagePromises = scriptData.scenes.map((scene, index) =>
      generateImage(scene.prompt)
        .then(imageUrl => ({ index, imageUrl, status: 'fulfilled' as const }))
        .catch(error => ({ index, error, status: 'rejected' as const }))
    );

    const results = await Promise.all(imagePromises);
    
    setScriptData(prevData => {
      if (!prevData) return null;
      const newScenes = [...prevData.scenes];
      results.forEach(result => {
        if (result.status === 'fulfilled') {
          newScenes[result.index].generatedImage = result.imageUrl;
        } else {
          console.error(`Failed to generate image for scene ${result.index}`, result.error);
          // Optionally set an error state on the scene object
        }
      });
      return { ...prevData, scenes: newScenes };
    });
    setStep('complete');
  };

  const resetAll = () => {
    setStep('idle');
    setIsLoading(false);
    setError(null);
    setSelectedCategory(null);
    setTopics([]);
    setSelectedTopic(null);
    setSettings({ sceneCount: 5, imageStyle: '한국 웹툰', aspectRatio: '9:16 쇼츠용' });
    setScriptData(null);
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center my-8 p-6">
          <Spinner />
          <p className="mt-4 text-lg text-muted-foreground animate-pulse">AI가 작업 중입니다...</p>
        </div>
      );
    }
    
    if (error) {
       return (
        <div className="my-4 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg">
          <p className="font-bold">오류 발생</p>
          <p>{error}</p>
          <button onClick={resetAll} className="mt-4 px-4 py-2 bg-secondary rounded-md hover:bg-muted">
            처음부터 다시 시작
          </button>
        </div>
      );
    }

    switch(step) {
      case 'idle':
        return <button onClick={() => setStep('category_select')} className="px-6 py-3 bg-primary text-foreground font-semibold rounded-md hover:bg-primary/90">시작</button>;
      case 'category_select':
        return (
          <CategorySelectStep
            setIsLoading={setIsLoading}
            setError={setError}
            setSelectedCategory={setSelectedCategory}
            setTopics={setTopics}
            setStep={setStep}
          />
        );
      case 'topic_select':
        return (
          <TopicSelectStep
            category={selectedCategory!}
            topics={topics}
            onSelect={(topic) => {
              setSelectedTopic(topic);
              setStep('settings_select');
            }}
          />
        );
      case 'settings_select':
        return (
          <SettingsStep
            topic={selectedTopic!}
            settings={settings}
            setSettings={setSettings}
            setIsLoading={setIsLoading}
            setError={setError}
            setScriptData={setScriptData}
            setStep={setStep}
          />
        );
      case 'script_display':
        return (
          <ScriptDisplayStep
            scriptData={scriptData!}
            onGenerateImages={handleGenerateAllImages}
          />
        );
      case 'generating_images':
      case 'complete':
        return (
           <FinalResultDisplay
             scriptData={scriptData!}
             isGenerating={step === 'generating_images'}
           />
        );
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-6 bg-card border border-border rounded-xl shadow-lg">
        <div className="text-center">
          <FilmIcon className="mx-auto h-12 w-12 text-success" />
          <h1 className="text-2xl font-bold text-foreground mt-2">바이럴 썰 유튜브 쇼츠 생성기</h1>
          <p className="text-sm text-muted-foreground mt-2 mb-4">
            AI와의 대화를 통해 단계별로 바이럴 '썰' 쇼츠를 완성합니다.
          </p>
        </div>
        <div className="text-center">
            {renderContent()}
             {step !== 'idle' && (
                <button onClick={resetAll} className="mt-6 text-sm text-muted-foreground hover:text-foreground">처음부터 다시 시작</button>
            )}
        </div>
      </div>
    </div>
  );
};

export default ViralShortsGenerator;