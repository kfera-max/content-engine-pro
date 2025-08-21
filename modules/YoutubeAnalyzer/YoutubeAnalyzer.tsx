import React, { useState } from 'react';
import { analyzeYoutubeVideo, performYoutubeFollowUpAction } from '../../services/geminiService';
import { Spinner } from '../../components/Spinner';

const YoutubeAnalyzer: React.FC = () => {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFollowUpLoading, setIsFollowUpLoading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<string | null>(null);
  const [followUpResult, setFollowUpResult] = useState<string | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setError(null);
    setReport(null);
    setFollowUpResult(null);

    try {
      const result = await analyzeYoutubeVideo(url);
      setReport(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFollowUp = async (action: string, index: number) => {
    if (!report) return;

    setIsFollowUpLoading(index);
    setError(null);
    setFollowUpResult(null);

    try {
      const result = await performYoutubeFollowUpAction(report, action);
       if (action.startsWith('1.') || action.startsWith('8.')) { // HTML or Mindmap
        downloadFile(result, `youtube-analysis-${Date.now()}.html`, 'text/html');
        setFollowUpResult('HTML 파일이 다운로드되었습니다.');
      } else {
        setFollowUpResult(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsFollowUpLoading(null);
    }
  };

  const followUpActions = report?.split('**[추가 질문 목록]**')[1]?.trim().split('\n').filter(line => /^\d/.test(line));

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="p-6 bg-gray-800 border border-gray-700 rounded-xl shadow-lg">
        <h1 className="text-2xl font-bold text-center text-white mb-2">유튜브 분석 전문가</h1>
        <p className="text-sm text-center text-gray-400 mb-4">분석하고 싶은 YouTube 영상의 URL을 입력해주세요.</p>
        <form onSubmit={handleAnalyze} className="flex gap-2">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="flex-grow bg-gray-700 border border-gray-600 rounded-md px-4 py-2 text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            disabled={isLoading}
            required
          />
          <button
            type="submit"
            disabled={isLoading || !url.trim()}
            className="px-6 py-2 bg-blue-600 rounded-md text-white font-semibold hover:bg-blue-700 disabled:bg-gray-500 disabled:cursor-not-allowed"
          >
            {isLoading ? '분석 중...' : '분석 시작'}
          </button>
        </form>
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center my-8 p-6 bg-gray-800/50 rounded-lg">
          <Spinner />
          <p className="mt-4 text-lg text-gray-300 animate-pulse">AI가 영상을 분석하고 있습니다...</p>
        </div>
      )}
      
      {error && (
        <div className="my-4 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg">
            <p className="font-bold">오류 발생</p>
            <p>{error}</p>
        </div>
      )}

      {report && (
        <div className="p-6 bg-gray-800 border border-gray-700 rounded-xl shadow-lg">
            <div className="prose prose-invert max-w-none prose-h3:text-xl prose-h3:text-blue-300 prose-strong:text-white">
                <pre className="whitespace-pre-wrap font-sans bg-transparent p-0">{report.split('**[추가 질문 목록]**')[0]}</pre>
            </div>
            
            <div className="mt-6 border-t border-gray-700 pt-6">
                <h3 className="text-xl font-bold text-green-400 mb-3">추가 작업 제안</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {followUpActions?.map((action, index) => (
                        <button
                            key={index}
                            onClick={() => handleFollowUp(action, index + 1)}
                            disabled={!!isFollowUpLoading}
                            className="w-full text-left p-3 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed text-sm flex items-center"
                        >
                            {isFollowUpLoading === index + 1 && <Spinner />}
                            <span className="ml-2">{action}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
      )}

      {followUpResult && (
        <div className="p-6 bg-gray-800 border border-gray-700 rounded-xl shadow-lg">
            <h3 className="text-xl font-bold text-purple-400 mb-3">추가 작업 결과</h3>
            <pre className="whitespace-pre-wrap font-sans bg-gray-900 p-4 rounded-md text-gray-200 text-sm">{followUpResult}</pre>
        </div>
      )}

    </div>
  );
};

export default YoutubeAnalyzer;
