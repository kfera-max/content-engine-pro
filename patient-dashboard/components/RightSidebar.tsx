import React from 'react';
import PatientProfile from './PatientProfile';
import AIRecommendations from './AIRecommendations';
import ProcedureHistory from './ProcedureHistory';
import { PatientData } from '../types';

interface RightSidebarProps {
  patientData: PatientData;
  onSendRecommendation: (recommendationId: string) => void;
  t: (key: string) => string;
}

const RightSidebar: React.FC<RightSidebarProps> = ({
  patientData,
  onSendRecommendation,
  t,
}) => {
  return (
    <div className="p-4 space-y-6 animate-fade-in">
      <PatientProfile patient={patientData.patient} t={t} />
      <AIRecommendations
        recommendations={patientData.recommendations}
        onSend={onSendRecommendation}
        t={t}
      />
      <ProcedureHistory procedures={patientData.procedureHistory} t={t} />
    </div>
  );
};

export default RightSidebar;
