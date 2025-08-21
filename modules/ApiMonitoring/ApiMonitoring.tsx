import React, { useState } from 'react';
import { analyzeApiUsage } from '../../services/geminiService';
import { Spinner } from '../../components/Spinner';
import { ChartBarIcon } from '../../components/icons/ChartBarIcon';

const ApiMonitoring: React.FC = () => {
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisReport, setAnalysisReport] = useState<string | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;

    setIsLoading(true);
    setError(null);
    setAnalysisReport(null);

    try {
      const result = await analyzeApiUsage(userInput);
      setAnalysisReport(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="p-6 bg-card border border-border rounded-xl shadow-lg">
        <div className="text-center">
            <ChartBarIcon className="mx-auto h-12 w-12 text-amber-400" />
            <h1 className="text-2xl font-bold text-foreground mt-2">AI API 비용 최적화 전문가</h1>
            <p className="text-sm text-muted-foreground mt-2 mb-4">
            아래에 분석하고 싶은 코드나 프롬프트를 붙여넣으세요. AI가 비용을 절감할 수 있는 방법을 분석해 드립니다.
            </p>
        </div>
        <form onSubmit={handleAnalyze}>
          <textarea
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="[여기에 분석을 원하는 코드 또는 프롬프트를 붙여넣으세요]"
            className="w-full h-48 bg-card/50 border border-border rounded-md p-4 font-mono text-sm text-foreground focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
            disabled={isLoading}
            required
          />
          <button
            type="submit"
            disabled={isLoading || !userInput.trim()}
            className="mt-4 w-full px-6 py-3 bg-amber-600 rounded-md text-foreground font-semibold hover:bg-amber-700 disabled:bg-muted disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isLoading ? '분석 중...' : '비용 최적화 분석 시작'}
          </button>
        </form>
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center my-8 p-6 bg-card/50 rounded-lg">
          <Spinner />
          <p className="mt-4 text-lg text-muted-foreground animate-pulse">AI 전문가가 코드를 분석하고 있습니다...</p>
        </div>
      )}
      
      {error && (
        <div className="my-4 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg">
            <p className="font-bold">분석 오류</p>
            <p>{error}</p>
        </div>
      )}

      {analysisReport && (
        <div className="p-6 bg-card border border-border rounded-xl shadow-lg">
            <h2 className="text-xl font-bold text-accent mb-4">분석 보고서</h2>
            <div className="prose prose-invert max-w-none prose-h3:text-xl prose-h3:text-accent prose-strong:text-foreground prose-code:bg-secondary prose-code:p-1 prose-code:rounded prose-pre:bg-card/50 prose-pre:border prose-pre:border-border">
                 <pre className="whitespace-pre-wrap font-sans bg-transparent p-0">{analysisReport}</pre>
            </div>
        </div>
      )}
    </div>
  );
};

export default ApiMonitoring;