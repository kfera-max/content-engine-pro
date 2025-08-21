import React from 'react';
import type { ViralShortsData } from '../../../types';
import { Spinner } from '../../../components/Spinner';

interface FinalResultDisplayProps {
  scriptData: ViralShortsData;
  isGenerating: boolean;
}

const FinalResultDisplay: React.FC<FinalResultDisplayProps> = ({ scriptData, isGenerating }) => {
  return (
    <div className="p-6 bg-gray-800 border border-gray-700 rounded-xl shadow-lg">
      <h2 className="text-2xl font-bold text-center text-white mb-4">
        {isGenerating ? '이미지 생성 중...' : '최종 결과물'}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {scriptData.scenes.map((scene, index) => (
          <div key={index} className="bg-gray-700 rounded-lg overflow-hidden">
            <div className="w-full aspect-[9/16] bg-gray-900 flex items-center justify-center">
              {scene.generatedImage ? 
                <img src={scene.generatedImage} alt={`Scene ${scene.sceneNumber}`} className="w-full h-full object-cover" /> : 
                <Spinner />
              }
            </div>
            <div className="p-3">
              <p className="text-xs font-bold text-white">SCENE #{scene.sceneNumber}</p>
              <p className="text-xs text-gray-300 mt-1">{scene.narration}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FinalResultDisplay;
