import React from 'react';
import { Patient } from '../types';
import Card from './shared/Card';
import Tag from './shared/Tag';

interface PatientProfileProps {
  patient: Patient;
  t: (key: string) => string;
}

const InfoItem: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
  <div>
    <p className="text-sm text-gray-400">{label}</p>
    <p className="text-md font-medium text-white">{value}</p>
  </div>
);

const PatientProfile: React.FC<PatientProfileProps> = ({ patient, t }) => {
  return (
    <Card title={t('patientProfileTitle')}>
      <div className="space-y-4">
        <div>
            <h3 className="text-2xl font-bold text-white">{patient.name}</h3>
            <p className="text-gray-400">{t('patientIdLabel')}: {patient.id}</p>
        </div>
        
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-700">
          <InfoItem label={t('ageLabel')} value={patient.age} />
          <InfoItem label={t('toneLabel')} value={patient.preferences.tone} />
          <InfoItem label={t('priceSensitivityLabel')} value={patient.preferences.priceSensitivity} />
          <InfoItem label={t('painSensitivityLabel')} value={patient.preferences.painSensitivity} />
        </div>

        <div>
          <h4 className="text-md font-semibold text-gray-300 mb-2">{t('goalsLabel')}</h4>
          <div className="flex flex-wrap gap-2">
            {patient.goals.map((goal) => (
              <Tag key={goal}>{goal}</Tag>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default PatientProfile;