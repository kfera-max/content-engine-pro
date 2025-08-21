import React from 'react';
import type { ViralShortsData } from '../../../types';

interface ScriptDisplayStepProps {
  scriptData: ViralShortsData;
  onGenerateImages: () => void;
}

const ScriptDisplayStep: React.FC<ScriptDisplayStepProps> = ({ scriptData, onGenerateImages }) => {
  return (
    <div className="space-y-6">
      <h3 className="text-xl font-bold">4. 대본 및 프롬프트 준비 완료</h3>
      <div className="p-4 bg-gray-900/50 rounded-md border border-gray-700 text-left">
        <h4 className="font-semibold text-cyan-300">✅ 캐릭터 설정 (English)</h4>
        <p className="font-mono text-sm">{scriptData.characterSetting}</p>
      </div>
      {scriptData.scenes.map((scene, i) => (
        <div key={i} className="p-4 bg-gray-800 rounded-md border border-gray-700 text-left">
          <h4 className="font-bold text-lg">SCENE #{scene.sceneNumber}: {scene.title}</h4>
          <p><strong className="text-gray-400">나레이션:</strong> {scene.narration}</p>
          <p className="font-mono text-xs mt-2"><strong className="text-gray-400">프롬프트:</strong> {scene.prompt}</p>
        </div>
      ))}
      <div className="text-center p-4 bg-green-900/50 rounded-md border border-green-700">
        <p className="font-semibold text-green-300">✅ 대본과 프롬프트가 준비되었습니다. 마음에 드시면 아래 버튼을 눌러 모든 장면의 이미지를 즉시 생성해 주세요.</p>
        <button onClick={onGenerateImages} className="mt-4 px-6 py-3 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700">이제 이미지 만들어줘</button>
      </div>
    </div>
  );
};

export default ScriptDisplayStep;
