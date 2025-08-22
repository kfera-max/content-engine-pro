import React, { useState, useCallback, useMemo } from 'react';
import { mockPatients } from './constants';
import PatientList from './components/PatientList';
import LanguageSwitcher from './components/LanguageSwitcher';
import SidebarNav from './components/SidebarNav';
import ConversationHistory from './components/ConversationHistory';
import RightSidebar from './components/RightSidebar';
import SelectPatientPlaceholder from './components/SelectPatientPlaceholder';
import { PatientData, Language, RecommendationStatus, MessageSender, MessageChannel } from './types';
import { translations } from './translations';

const App: React.FC = () => {
  const [patients, setPatients] = useState<PatientData[]>(mockPatients);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(mockPatients[0].patient.id);
  const [language, setLanguage] = useState<Language>('ko');

  const handleSelectPatient = useCallback((patientId: string) => {
    setSelectedPatientId(patientId);
  }, []);

  const handleSendRecommendation = useCallback((recommendationId: string) => {
    if (!selectedPatientId) return;
    setPatients(prevPatients =>
      prevPatients.map(p =>
        p.patient.id === selectedPatientId
          ? {
              ...p,
              recommendations: p.recommendations.map(rec =>
                rec.id === recommendationId ? { ...rec, status: RecommendationStatus.SENT } : rec
              ),
            }
          : p
      )
    );
  }, [selectedPatientId]);

  const handleSendMessage = useCallback((text: string) => {
    if (!text.trim() || !selectedPatientId) return;

    const newMessage = {
      id: `MSG-${Date.now()}`,
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sender: MessageSender.STAFF,
      channel: MessageChannel.INTERNAL,
    };

    setPatients(prevPatients =>
      prevPatients.map(p =>
        p.patient.id === selectedPatientId
          ? { ...p, conversationHistory: [...p.conversationHistory, newMessage] }
          : p
      )
    );
  }, [selectedPatientId]);

  const t = useCallback((key: string) => {
    return translations[language][key] || key;
  }, [language]);

  const selectedPatientData = useMemo(() => {
    return patients.find(p => p.patient.id === selectedPatientId) || null;
  }, [patients, selectedPatientId]);

  return (
    <div className="flex h-screen w-screen bg-gray-900 text-gray-300 font-sans">
      <SidebarNav t={t} />

      {/* Patient List Column */}
      <aside className="w-[350px] flex-shrink-0 bg-gray-800 border-r border-gray-700 flex flex-col">
        <PatientList
          patients={patients}
          selectedPatientId={selectedPatientId}
          onSelectPatient={handleSelectPatient}
          t={t}
        />
      </aside>

      {/* Main Content: Chat & Right Sidebar */}
      <div className="flex-1 flex min-w-0">
        {/* Chat Panel */}
        <main className="flex-1 flex flex-col min-w-0 bg-gray-850">
          {selectedPatientData ? (
            <ConversationHistory
              key={selectedPatientData.patient.id} // Re-mount component on patient change
              patient={selectedPatientData.patient}
              messages={selectedPatientData.conversationHistory}
              onSendMessage={handleSendMessage}
              t={t}
            />
          ) : (
            <SelectPatientPlaceholder t={t} />
          )}
        </main>

        {/* Right Sidebar */}
        <aside className="w-[350px] flex-shrink-0 bg-gray-800 border-l border-gray-700 overflow-y-auto">
           {selectedPatientData ? (
            <RightSidebar
              key={selectedPatientData.patient.id} // Re-mount component on patient change
              patientData={selectedPatientData}
              onSendRecommendation={handleSendRecommendation}
              t={t}
            />
          ) : (
            <SelectPatientPlaceholder t={t} />
          )}
        </aside>
      </div>

       <div className="absolute top-3 right-4 z-10">
          <LanguageSwitcher currentLanguage={language} onLanguageChange={setLanguage} />
       </div>
    </div>
  );
};

export default App;