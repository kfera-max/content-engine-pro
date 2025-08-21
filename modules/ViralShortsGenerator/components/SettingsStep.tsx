import React from 'react';
import { generateStoryScript } from '../../../services/geminiService';
import { ViralShortsData, ViralShortsScene } from '../../../types';

interface SettingsStepProps {
  topic: string;
  settings: { sceneCount: number; imageStyle: string; aspectRatio: string; };
  setSettings: React.Dispatch<React.SetStateAction<{ sceneCount: number; imageStyle: string; aspectRatio: string; }>>;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setScriptData: (data: ViralShortsData | null) => void;
  setStep: (step: 'script_display') => void;
}

const parseScriptResponse = (text: string): ViralShortsData | null => {
  try {
    const lines = text.split('\n').filter(line => line.trim() !== '');
    const characterSetting = lines.find(line => line.startsWith('✅ 캐릭터 설정 (English)'))?.replace('✅ 캐릭터 설정 (English)', '').trim() || 'N/A';
    const scenes = [];
    let currentScene: Partial<ViralShortsScene> = {};
    for (const line of lines) {
      if (line.startsWith('#### **[SCENE #')) {
        if (Object.keys(currentScene).length > 0) scenes.push(currentScene);
        currentScene = { sceneNumber: line.replace(/[^0-9]/g, '') };
      } else if (line.startsWith('**장면 제목:**')) currentScene.title = line.replace('**장면 제목:**', '').trim();
      else if (line.startsWith('**나레이션:**')) currentScene.narration = line.replace('**나레이션:**', '').trim();
      else if (line.startsWith('**이미지 프롬프트:**')) currentScene.prompt = line.replace('**이미지 프롬프트:**', '').trim();
    }
    if (Object.keys(currentScene).length > 0) scenes.push(currentScene);
    return { characterSetting, scenes: scenes as ViralShortsScene[] };
  } catch (error) {
    console.error("Failed to parse script response:", error);
    return null;
  }
};

const SettingsStep: React.FC<SettingsStepProps> = ({ topic, settings, setSettings, setIsLoading, setError, setScriptData, setStep }) => {
  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const aspectRatioParam = { '9:16 쇼츠용': '9:16', '1:1 정방형': '1:1', '16:9 와이드': '16:9' }[settings.aspectRatio] || '9:16';
      const result = await generateStoryScript(topic, settings.sceneCount, settings.imageStyle, aspectRatioParam);
      const parsed = parseScriptResponse(result);
      if(!parsed) throw new Error("AI 응답을 파싱하는 데 실패했습니다. 다시 시도해주세요.");
      setScriptData(parsed);
      setStep('script_display');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h3 className="text-xl font-bold mb-4">3. 세부 설정</h3>
      <p className="text-sm text-gray-400 mb-3">주제: {topic}</p>
      <form onSubmit={handleSettingsSubmit} className="space-y-4 max-w-sm mx-auto">
        <div>
          <label className="block text-sm font-medium mb-1">장면 수:</label>
          <select value={settings.sceneCount} onChange={e => setSettings({...settings, sceneCount: parseInt(e.target.value)})} className="w-full bg-gray-700 p-2 rounded-md">
            {[5,6,7,8].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">이미지 스타일:</label>
          <select value={settings.imageStyle} onChange={e => setSettings({...settings, imageStyle: e.target.value})} className="w-full bg-gray-700 p-2 rounded-md">
            <option>한국 웹툰</option><option>리얼리티 포토</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">이미지 비율:</label>
          <select value={settings.aspectRatio} onChange={e => setSettings({...settings, aspectRatio: e.target.value})} className="w-full bg-gray-700 p-2 rounded-md">
            <option>9:16 쇼츠용</option><option>1:1 정방형</option><option>16:9 와이드</option>
          </select>
        </div>
        <button type="submit" className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700">대본 및 프롬프트 생성</button>
      </form>
    </div>
  );
};

export default SettingsStep;