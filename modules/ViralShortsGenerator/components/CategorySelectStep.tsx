import React from 'react';
import { generateStoryTopics } from '../../../services/geminiService';

const CATEGORIES = [
  "달달한 연애썰", "짠내나는 이별썰", "바람/환승이별",
  "직장상사/동료 갈등", "진상손님 참교육", "사이다 복수썰",
  "눈물나는 감동실화", "소름돋는 반전스토리", "친구랑 손절한 썰",
  "가족/시월드 갈등", "일상 속 기묘한 이야기", "내가 겪은 황당한 썰"
];

interface CategorySelectStepProps {
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedCategory: (category: string) => void;
  setTopics: (topics: string[]) => void;
  setStep: (step: 'topic_select' | 'category_select') => void;
}

const CategorySelectStep: React.FC<CategorySelectStepProps> = ({ setIsLoading, setError, setSelectedCategory, setTopics, setStep }) => {
  const handleCategorySelect = async (category: string) => {
    setIsLoading(true);
    setError(null);
    setSelectedCategory(category);
    try {
      const result = await generateStoryTopics(category);
      setTopics(result);
      setStep('topic_select');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      setStep('category_select'); // Go back
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h3 className="text-xl font-bold mb-4">1. 카테고리 선택</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {CATEGORIES.map(cat => (
          <button key={cat} onClick={() => handleCategorySelect(cat)} className="p-3 bg-gray-700 hover:bg-gray-600 rounded-md text-sm transition">
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
};

export default CategorySelectStep;
