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
          <div className="flex-1 p-4 border border-border rounded-lg text-center">
              <h4 className="font-semibold text-lg mb-2">Generate Immediately</h4>
              <p className="text-sm text-muted-foreground mb-4">Create the content package right now and place it in the 'Writing' column.</p>
               <button onClick={onGenerateNow} disabled={isLoading} className="w-full inline-flex justify-center items-center px-6 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-foreground bg-success hover:bg-success/90 disabled:bg-secondary">
                  <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
                  {isLoading ? 'Generating...' : 'Generate Now'}
              </button>
          </div>
          <div className="flex-1 p-4 border border-border rounded-lg text-center">
              <h4 className="font-semibold text-lg mb-2">Schedule for Later</h4>
              <p className="text-sm text-muted-foreground mb-2">Set a time to publish. The content will appear in the 'Scheduled' column.</p>
              <input type="datetime-local" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} 
                     className="w-full bg-secondary border border-border rounded-md px-4 py-2 text-foreground" />
              <button onClick={() => onSchedule(scheduleTime)} disabled={isLoading || !scheduleTime} className="mt-2 w-full inline-flex justify-center items-center px-6 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-primary-foreground bg-primary hover:bg-primary/90 disabled:bg-secondary">
                  Schedule Post
              </button>
          </div>
      </div>
      <div className="text-center mt-6">
        <button onClick={onBack} className="px-4 py-2 bg-secondary rounded-md hover:bg-secondary/80">Back</button>
      </div>
    </div>
  );
};

export default Step3Schedule;
