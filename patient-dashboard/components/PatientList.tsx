import React from 'react';
import { PatientData, MessageChannel } from '../types';
import { KakaoIcon, NaverIcon, InstagramIcon, SearchIcon } from '../constants';

interface PatientListProps {
  patients: PatientData[];
  selectedPatientId: string | null;
  onSelectPatient: (patientId: string) => void;
  t: (key: string) => string;
}

const ChannelIcons: Record<MessageChannel, React.ReactNode> = {
    [MessageChannel.KAKAO]: <KakaoIcon className="w-5 h-5 text-yellow-400 fill-current" />,
    [MessageChannel.NAVER]: <NaverIcon className="w-5 h-5 text-green-400" />,
    [MessageChannel.INSTAGRAM]: <InstagramIcon className="w-5 h-5 text-pink-400" />,
    [MessageChannel.INTERNAL]: <div className="w-5 h-5 rounded-full bg-gray-500" />,
  };


const PatientList: React.FC<PatientListProps> = ({ patients, selectedPatientId, onSelectPatient, t }) => {

  const getPatientChannel = (patient: PatientData): MessageChannel => {
    return patient.conversationHistory[0]?.channel || MessageChannel.INTERNAL;
  }

  const getLastMessage = (patient: PatientData) => {
    const history = patient.conversationHistory;
    return history.length > 0 ? history[history.length - 1] : { text: 'No messages yet.', timestamp: '' };
  }

  return (
    <div className="flex flex-col h-full">
      <header className="p-4 border-b border-gray-700 flex-shrink-0">
        <h2 className="text-xl font-semibold text-white">{t('patientListTitle')}</h2>
        <div className="relative mt-3">
          <input
            type="text"
            placeholder={t('searchByName')}
            className="w-full bg-gray-700 rounded-md pl-10 pr-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <SearchIcon className="h-5 w-5 text-gray-400" />
          </div>
        </div>
      </header>
      <div className="flex-grow overflow-y-auto">
        {patients.map((p) => {
          const isSelected = p.patient.id === selectedPatientId;
          const channel = getPatientChannel(p);
          const lastMessage = getLastMessage(p);
          return (
            <button
              key={p.patient.id}
              onClick={() => onSelectPatient(p.patient.id)}
              className={`w-full text-left p-4 flex items-start space-x-3 transition-colors duration-150 ${
                isSelected ? 'bg-teal-600/30' : 'hover:bg-gray-700/50'
              }`}
            >
              <div className="flex-shrink-0 pt-1">
                {ChannelIcons[channel]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <p className={`font-semibold truncate ${isSelected ? 'text-white' : 'text-gray-200'}`}>{p.patient.name}</p>
                  <p className={`text-xs flex-shrink-0 ${isSelected ? 'text-gray-300' : 'text-gray-400'}`}>{lastMessage.timestamp}</p>
                </div>
                <p className={`text-sm truncate ${isSelected ? 'text-gray-200' : 'text-gray-400'}`}>{lastMessage.text}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PatientList;