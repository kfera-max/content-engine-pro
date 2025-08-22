
import React from 'react';
import { Recommendation } from '../types';
import Card from './shared/Card';
import RecommendationCard from './RecommendationCard';

interface AIRecommendationsProps {
  recommendations: Recommendation[];
  onSend: (id: string) => void;
  t: (key: string) => string;
}

const AIRecommendations: React.FC<AIRecommendationsProps> = ({ recommendations, onSend, t }) => {
  return (
    <Card title={t('aiRecommendationsTitle')}>
      <div className="space-y-4">
        {recommendations.map((rec) => (
          <RecommendationCard key={rec.id} recommendation={rec} onSend={onSend} t={t} />
        ))}
      </div>
    </Card>
  );
};

export default AIRecommendations;
