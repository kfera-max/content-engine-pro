import React from 'react';
import { UsersIcon } from '../constants';

interface SelectPatientPlaceholderProps {
  t: (key: string) => string;
}

const SelectPatientPlaceholder: React.FC<SelectPatientPlaceholderProps> = ({ t }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 p-8">
      <UsersIcon className="w-16 h-16 mb-4" />
      <h3 className="text-lg font-semibold text-gray-400">{t('selectPatientPlaceholder')}</h3>
      <p className="max-w-xs mt-1 text-sm">
        Once you select a patient, their conversation and details will appear here.
      </p>
    </div>
  );
};

export default SelectPatientPlaceholder;
