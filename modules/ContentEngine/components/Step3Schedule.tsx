import React, { useState } from 'react';
import { PlusIcon } from '../../../components/icons/PlusIcon';

interface Step3ScheduleProps {
  isLoading: boolean;
  onGenerateNow: () => void;
  onSchedule: (scheduleTime: string) => void;
  onBack: () => void;
}

const Step3Schedule: React.FC<Step3ScheduleProps> = ({ isLoading, onGenerateNow, onSchedule, onBack }) => {
  const [scheduleTime, setScheduleTime] = useState('');

  return (
    <div>
      <h3 className="text-xl font-bold text-center mb-4">Step 3: Generate or Schedule</h3>
      <div className="flex flex-col md:flex-row gap-4 max-w-2xl mx-auto">
          <div className="flex-1 p-4 border border-gray-600 rounded-lg text-center">
              <h4 className="font-semibold text-lg mb-2">Generate Immediately</h4>
              <p className="text-sm text-gray-400 mb-4">Create the content package right now and place it in the 'Writing' column.</p>
               <button onClick={onGenerateNow} disabled={isLoading} className="w-full inline-flex justify-center items-center px-6 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-600">
                  <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
                  {isLoading ? 'Generating...' : 'Generate Now'}
              </button>
          </div>
          <div className="flex-1 p-4 border border-gray-600 rounded-lg text-center">
              <h4 className="font-semibold text-lg mb-2">Schedule for Later</h4>
              <p className="text-sm text-gray-400 mb-2">Set a time to publish. The content will appear in the 'Scheduled' column.</p>
              <input type="datetime-local" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} 
                     className="w-full bg-gray-700 border border-gray-600 rounded-md px-4 py-2 text-white" />
              <button onClick={() => onSchedule(scheduleTime)} disabled={isLoading || !scheduleTime} className="mt-2 w-full inline-flex justify-center items-center px-6 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-600">
                  Schedule Post
              </button>
          </div>
      </div>
      <div className="text-center mt-6">
        <button onClick={onBack} className="px-4 py-2 bg-gray-600 rounded-md hover:bg-gray-500">Back</button>
      </div>
    </div>
  );
};

export default Step3Schedule;
