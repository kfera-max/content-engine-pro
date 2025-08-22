
import React from 'react';
import { Procedure } from '../types';
import Card from './shared/Card';

interface ProcedureHistoryProps {
  procedures: Procedure[];
  t: (key: string) => string;
}

const ProcedureHistory: React.FC<ProcedureHistoryProps> = ({ procedures, t }) => {
  return (
    <Card title={t('procedureHistoryTitle')}>
      <ul className="divide-y divide-gray-700">
        {procedures.map((proc) => (
          <li key={proc.id} className="py-3">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-semibold text-white">{proc.name}</p>
                <p className="text-sm text-gray-400">{proc.area}</p>
              </div>
              <p className="text-sm text-gray-400">{proc.date}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
};

export default ProcedureHistory;
