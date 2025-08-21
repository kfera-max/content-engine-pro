import React, { useState } from 'react';
import { generateAppDevelopmentPlan } from '../../services/geminiService';
import { Spinner } from '../../components/Spinner';
import { ClipboardListIcon } from '../../components/icons/ClipboardListIcon';

const ProductManager: React.FC = () => {
  const [featureList, setFeatureList] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!featureList.trim()) return;

    setIsLoading(true);
    setError(null);
    setReport(null);

    try {
      const result = await generateAppDevelopmentPlan(featureList);
      setReport(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="p-6 bg-gray-800 border border-gray-700 rounded-xl shadow-lg">
        <div className="text-center">
          <ClipboardListIcon className="mx-auto h-12 w-12 text-indigo-400" />
          <h1 className="text-2xl font-bold text-white mt-2">수석 프로덕트 매니저 (PM)</h1>
          <p className="text-sm text-gray-400 mt-2 mb-4">
            앱의 핵심 기능 목록을 입력하시면, AI가 전문적인 '신규 앱 개발 기획서 및 기술 전략'을 생성해 드립니다.
          </p>
        </div>
        <form onSubmit={handleSubmit}>
          <textarea
            value={featureList}
            onChange={(e) => setFeatureList(e.target.value)}
            placeholder="[여기에 만들고 싶은 앱의 핵심 기능 목록을 자유롭게 작성해주세요]"
            className="w-full h-48 bg-gray-900/50 border border-gray-600 rounded-md p-4 text-sm text-gray-200 focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
            disabled={isLoading}
            required
          />
          <button
            type="submit"
            disabled={isLoading || !featureList.trim()}
            className="mt-4 w-full px-6 py-3 bg-indigo-600 rounded-md text-white font-semibold hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isLoading ? '분석 중...' : '개발 기획서 생성'}
          </button>
        </form>
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center my-8 p-6 bg-gray-800/50 rounded-lg">
          <Spinner />
          <p className="mt-4 text-lg text-gray-300 animate-pulse">수석 PM이 기획서를 작성하고 있습니다...</p>
        </div>
      )}
      
      {error && (
        <div className="my-4 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-lg">
            <p className="font-bold">기획서 생성 오류</p>
            <p>{error}</p>
        </div>
      )}

      {report && (
        <div className="p-6 bg-gray-800 border border-gray-700 rounded-xl shadow-lg">
            <h2 className="text-xl font-bold text-indigo-300 mb-4">앱 개발 기획서 및 기술 전략</h2>
            <div className="prose prose-invert max-w-none prose-h3:text-xl prose-h3:text-indigo-300 prose-strong:text-white prose-code:bg-gray-700 prose-code:p-1 prose-code:rounded">
                 <pre className="whitespace-pre-wrap font-sans bg-transparent p-0">{report}</pre>
            </div>
        </div>
      )}
    </div>
  );
};

export default ProductManager;
