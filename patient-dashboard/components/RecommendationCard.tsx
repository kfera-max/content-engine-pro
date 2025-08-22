
import React from 'react';
import { Recommendation, RecommendationType, RecommendationStatus } from '../types';
import { BellIcon, SyringeIcon, BookIcon } from '../constants';

interface RecommendationCardProps {
  recommendation: Recommendation;
  onSend: (id: string) => void;
  t: (key: string) => string;
}

const RecommendationCard: React.FC<RecommendationCardProps> = ({ recommendation, onSend, t }) => {
  const { id, type, title, description, confidence, status } = recommendation;

  const ICONS: Record<RecommendationType, React.ReactNode> = {
    [RecommendationType.REMINDER]: <BellIcon className="h-6 w-6 text-blue-400" />,
    [RecommendationType.PROCEDURE]: <SyringeIcon className="h-6 w-6 text-purple-400" />,
    [RecommendationType.EDUCATION]: <BookIcon className="h-6 w-6 text-green-400" />,
  };

  const isSent = status === RecommendationStatus.SENT;

  return (
    <div className="bg-gray-700/50 p-4 rounded-lg flex items-start space-x-4 transition-all duration-200 hover:bg-gray-700">
      <div className="flex-shrink-0">{ICONS[type]}</div>
      <div className="flex-grow">
        <div className="flex justify-between items-center">
          <h4 className="font-bold text-white">{title}</h4>
          <span className="text-xs font-mono text-cyan-300 bg-cyan-900/50 px-2 py-1 rounded">
            {confidence}%
          </span>
        </div>
        <p className="text-sm text-gray-300 mt-1">{description}</p>
      </div>
      <button
        onClick={() => onSend(id)}
        disabled={isSent}
        className={`flex-shrink-0 px-4 py-2 text-sm font-semibold rounded-md transition-colors duration-200 ${
          isSent
            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
            : 'bg-teal-600 text-white hover:bg-teal-500'
        }`}
      >
        {isSent ? t('sentButton') : t('sendButton')}
      </button>
    </div>
  );
};

export default RecommendationCard;
