import React, { useState } from 'react';
import { generateViralMarketingScript } from '../../services/geminiService';
import { Spinner } from '../../components/Spinner';
import { MegaphoneIcon } from '../../components/icons/MegaphoneIcon';
import type { ViralMarketingScript, ViralMarketingScene } from '../../types';

const parseScriptResponse = (text: string): ViralMarketingScript | null => {
  try {
    const parts = text.split('---').map(p => p.trim());
    if (parts.length < 4) throw new Error("Invalid response format: not enough parts.");

    const characterSetting = parts[0].replace(/### ✅ 캐릭터 설정/g, '').replace('*', '').trim();
    
    const scenesText = parts[1];
    const scenes: ViralMarketingScene[] = scenesText.split(/#### \[(SCENE #[0-9]+)\]/g).slice(1).reduce((acc, curr, i, arr) => {
        if (i % 2 === 0) { // This is the scene number capture group
            const sceneContent = arr[i+1];
            if (sceneContent) {
                const sceneNumber = curr;
                const directingMatch = sceneContent.match(/\* \*\*연출 지시:\*\*\s*\((.*?)\)/s);
                const narrationMatch = sceneContent.match(/\* \*\*나레이션 \((.*?)\):\*\*\s*\((.*?)\)/s);
                const koreanPromptMatch = sceneContent.match(/\* \*\*Korean:\*\*\s*\((.*?)\)/s);
                const englishPromptMatch = sceneContent.match(/\* \*\*English:\*\*\s*\((.*?)\)/s);
                
                acc.push({
                    sceneNumber: sceneNumber,
                    directing: directingMatch ? directingMatch[1].trim() : 'N/A',
                    narration: narrationMatch ? narrationMatch[2].trim() : 'N/A',
                    narrationSeconds: narrationMatch ? narrationMatch[1].trim() : 'N/A',
                    promptKorean: koreanPromptMatch ? koreanPromptMatch[1].trim() : 'N/A',
                    promptEnglish: englishPromptMatch ? englishPromptMatch[1].trim() : 'N/A',
                });
            }
        }
        return acc;
    }, [] as ViralMarketingScene[]);

    const suggestionsText = parts[2];
    const titlesMatch = suggestionsText.match(/\* \*\*영상 제목 아이디어 \(3개\):\*\*\s*\n1\.\s*(.*?)\n2\.\s*(.*?)\n3\.\s*(.*?)\n/s);
    const hashtagsMatch = suggestionsText.match(/\* \*\*추천 해시태그 \(5개\):\*\*\s*(.*?)\n/s);
    const keywordsMatch = suggestionsText.match(/\* \*\*인기 키워드 \(10개, 콤마로 구분\):\*\*\s*(.*?)\n/s);
    const musicMatch = suggestionsText.match(/\* \*\*영상에 사용하기 좋은 배경음악 추천:\*\*\s*(.*?)$/s);
    
    const suggestions = {
        titles: titlesMatch ? [titlesMatch[1], titlesMatch[2], titlesMatch[3]].map(t => t.trim()) : [],
        hashtags: hashtagsMatch ? hashtagsMatch[1].trim().split(/\s+/g) : [],
        keywords: keywordsMatch ? keywordsMatch[1].trim().split(',').map(k => k.trim()) : [],
        music: musicMatch ? musicMatch[1].trim() : 'N/A',
    };

    const narrationCollection = parts[3].replace(/### ✅ 나레이션 모음/g, '').trim();

    return { characterSetting, scenes, suggestions, narrationCollection };
  } catch (error) {
    console.error("Failed to parse AI response:", error);
    return null;
  }
};


const ViralMarketingShorts: React.FC = () => {
  const [procedureName, setProcedureName] = useState('');
  const [productFeatures, setProductFeatures] = useState('');
  const [sceneCount, setSceneCount] = useState(5);
  const [imageStyle, setImageStyle] = useState('웹툰 스타일');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [script, setScript] = useState<ViralMarketingScript | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!procedureName.trim() || !productFeatures.trim()) return;

    setIsLoading(true);
    setError(null);
    setScript(null);

    try {
      const resultText = await generateViralMarketingScript(
        procedureName,
        productFeatures,
        sceneCount,
        imageStyle
      );
      const parsedScript = parseScriptResponse(resultText);
      if (parsedScript) {
        setScript(parsedScript);
      } else {
        throw new Error("Failed to parse the script from AI response. Please try again.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const copyToClipboard = (text: string) => {
      navigator.clipboard.writeText(text);
      // You could add a toast notification here
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="p-6 bg-card border border-border rounded-xl shadow-lg">
        <div className="text-center">
            <MegaphoneIcon className="mx-auto h-12 w-12 text-pink-400" />
            <h1 className="text-2xl font-bold text-foreground mt-2">바이럴 마케팅 썰 쇼츠 생성기</h1>
            <p className="text-sm text-muted-foreground mt-2 mb-4">
              시술/제품 정보만 입력하면, AI가 즉시 바이럴될 '썰' 형식의 쇼츠 영상 패키지를 생성합니다.
            </p>
        </div>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-muted-foreground mb-1">시술/제품명</label>
            <input
              type="text"
              value={procedureName}
              onChange={(e) => setProcedureName(e.target.value)}
              placeholder="예: 엘란쎄"
              className="w-full bg-secondary border-border rounded-md px-3 py-2"
              required
            />
          </div>
           <div className="md:col-span-2">
            <label className="block text-sm font-medium text-muted-foreground mb-1">제품 특징</label>
            <input
              type="text"
              value={productFeatures}
              onChange={(e) => setProductFeatures(e.target.value)}
              placeholder="예: 콜라겐필러, 효과: 볼륨 + 탄력, 유지기간: 24개월"
              className="w-full bg-secondary border-border rounded-md px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">장면 수</label>
            <select
              value={sceneCount}
              onChange={(e) => setSceneCount(parseInt(e.target.value))}
              className="w-full bg-secondary border-border rounded-md px-3 py-2"
            >
              {[5, 6, 7, 8].map(n => <option key={n} value={n}>{n}개</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">이미지 스타일</label>
            <select
              value={imageStyle}
              onChange={(e) => setImageStyle(e.target.value)}
              className="w-full bg-secondary border-border rounded-md px-3 py-2"
            >
              <option>웹툰 스타일</option>
              <option>실사 스타일</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 px-6 py-3 bg-pink-600 rounded-md text-foreground font-semibold hover:bg-pink-700 disabled:bg-muted flex items-center justify-center"
            >
              {isLoading ? '생성 중...' : '바이럴 쇼츠 패키지 생성'}
            </button>
          </div>
        </form>
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center my-8 p-6 bg-card/50 rounded-lg">
          <Spinner />
          <p className="mt-4 text-lg text-muted-foreground animate-pulse">AI 크리에이티브 디렉터가 작업 중입니다...</p>
        </div>
      )}

      {error && (
        <div className="my-4 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg">
          <p className="font-bold">생성 오류</p>
          <p>{error}</p>
        </div>
      )}

      {script && (
        <div className="space-y-6">
          <div className="p-6 bg-card border border-border rounded-xl">
            <h3 className="text-xl font-bold text-cyan-300 mb-2">✅ 캐릭터 설정</h3>
            <p className="text-muted-foreground">{script.characterSetting}</p>
          </div>

          <div className="space-y-4">
            {script.scenes.map((scene, index) => (
              <div key={index} className="p-4 bg-card border border-border rounded-xl">
                <h4 className="font-bold text-lg text-foreground mb-3">{scene.sceneNumber}</h4>
                <div className="space-y-3">
                  <p><strong className="text-muted-foreground">연출 지시:</strong> {scene.directing}</p>
                  <p><strong className="text-muted-foreground">나레이션 ({scene.narrationSeconds}):</strong> {scene.narration}</p>
                  <div>
                    <strong className="text-muted-foreground block mb-1">이미지 프롬프트:</strong>
                    <div className="space-y-2">
                      <div className="p-2 bg-card/50 rounded-md">
                        <p className="text-xs text-muted-foreground">Korean:</p>
                        <p className="text-sm">{scene.promptKorean}</p>
                      </div>
                      <div className="p-2 bg-card/50 rounded-md">
                        <p className="text-xs text-muted-foreground">English:</p>
                        <div className="flex justify-between items-start">
                           <p className="text-sm font-mono flex-1">{scene.promptEnglish}</p>
                           <button onClick={() => copyToClipboard(scene.promptEnglish)} className="ml-2 px-2 py-1 text-xs bg-secondary hover:bg-muted rounded">Copy</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 bg-card border border-border rounded-xl">
             <h3 className="text-xl font-bold text-cyan-300 mb-3">✅ 추가 제안</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h4 className="font-semibold text-foreground mb-2">영상 제목 아이디어 (3개)</h4>
                    <ul className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                       {script.suggestions.titles.map((title, i) => <li key={i}>{title}</li>)}
                    </ul>
                </div>
                 <div>
                    <h4 className="font-semibold text-foreground mb-2">추천 해시태그 (5개)</h4>
                    <p className="text-sm text-primary">{script.suggestions.hashtags.join(' ')}</p>
                </div>
                <div className="md:col-span-2">
                    <h4 className="font-semibold text-foreground mb-2">인기 키워드 (10개)</h4>
                    <p className="text-sm text-muted-foreground">{script.suggestions.keywords.join(', ')}</p>
                </div>
                <div>
                    <h4 className="font-semibold text-foreground mb-2">배경음악 추천</h4>
                    <p className="text-sm text-muted-foreground">{script.suggestions.music}</p>
                </div>
             </div>
          </div>
          
           <div className="p-6 bg-card border border-border rounded-xl">
             <div className="flex justify-between items-center mb-3">
                <h3 className="text-xl font-bold text-cyan-300">✅ 나레이션 모음</h3>
                <button onClick={() => copyToClipboard(script.narrationCollection)} className="px-3 py-1.5 text-sm bg-primary hover:bg-primary/90 rounded">Copy All</button>
             </div>
             <pre className="whitespace-pre-wrap font-sans bg-card/50 p-4 rounded-md text-foreground text-sm">{script.narrationCollection}</pre>
          </div>

        </div>
      )}
    </div>
  );
};

export default ViralMarketingShorts;