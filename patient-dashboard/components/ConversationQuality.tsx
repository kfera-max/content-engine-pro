
import React from 'react';
import { ConversationQuality as Quality, Sentiment } from '../types';
import Card from './shared/Card';
import Gauge from './shared/Gauge';

interface ConversationQualityProps {
  quality: Quality;
  t: (key: string) => string;
}

const QualityMetric: React.FC<{ label: string; value: string | number; accent?: string }> = ({ label, value, accent = 'text-white' }) => (
    <div className="text-center">
        <p className={`text-2xl font-bold tracking-tighter ${accent}`}>{value}</p>
        <p className="text-xs text-gray-400 uppercase tracking-wider">{label}</p>
    </div>
);

const ConversationQuality: React.FC<ConversationQualityProps> = ({ quality, t }) => {
    
  const sentimentColor = {
    [Sentiment.POSITIVE]: 'text-green-400',
    [Sentiment.NEUTRAL]: 'text-yellow-400',
    [Sentiment.NEGATIVE]: 'text-red-400'
  }[quality.sentiment];

  return (
    <Card title={t('conversationQualityTitle')}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="md:col-span-1">
          <Gauge value={quality.overallScore} label={t('overallScoreLabel')} />
        </div>
        <div className="md:col-span-2 grid grid-cols-2 gap-y-6 gap-x-4">
            <QualityMetric label={t('sentimentLabel')} value={quality.sentiment} accent={sentimentColor} />
            <QualityMetric label={t('fcrLabel')} value={`${quality.firstContactResolution}%`} />
            <QualityMetric label={t('policyRisksLabel')} value={quality.policyRisks} />
        </div>
      </div>
      <div className="mt-6 pt-4 border-t border-gray-700">
        <h4 className="text-sm font-semibold text-gray-400">{t('coachingNoteLabel')}</h4>
        <p className="text-sm text-gray-300 italic mt-1">"{quality.coachingNote}"</p>
      </div>
    </Card>
  );
};

export default ConversationQuality;
