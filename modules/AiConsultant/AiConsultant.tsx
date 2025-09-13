import React, { useState, useRef, useEffect } from 'react';
import { getAiConsultantResponse } from '../../services/geminiService';
import { Spinner } from '../../components/Spinner';
import { useSettings } from '../../contexts/SettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import { logService } from '../../services/logService';
import { LogLevel } from '../../types';

interface Message {
  role: 'user' | 'model';
  text: string;
}

const AiConsultant: React.FC = () => {
  const { systemConfig } = useSettings();
  const { currentUser } = useAuth();
  const [conversation, setConversation] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll to the bottom of the chat container when a new message is added
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [conversation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading) return;

    setError(null);
    const userMessage: Message = { role: 'user', text: userInput };
    setConversation(prev => [...prev, userMessage]);
    setUserInput('');
    setIsLoading(true);

    try {
      const responseText = await getAiConsultantResponse(userInput, systemConfig, currentUser?.id);
      const modelMessage: Message = { role: 'model', text: responseText };
      setConversation(prev => [...prev, modelMessage]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(errorMessage);
      logService.log(LogLevel.ERROR, `AI Consultant Error: ${errorMessage}`, { userId: currentUser?.id });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto bg-card border border-border rounded-xl shadow-lg">
      <header className="p-4 border-b border-border flex-shrink-0">
        <h1 className="text-xl font-bold text-center text-foreground">이지동안 AI상담사: 오실장</h1>
        <p className="text-sm text-center text-muted-foreground">무엇이든 물어보세요. 15년차 전문 상담실장이 답변해 드립니다.</p>
      </header>
      
      <div ref={chatContainerRef} className="flex-1 p-6 overflow-y-auto space-y-6 min-h-0">
        {conversation.length === 0 && !isLoading && (
          <div className="text-center text-muted-foreground">
            <p>안녕하세요! 이지동안 AI 상담 총괄 실장 '젬-컨설턴트'입니다.</p>
            <p>피부 고민이나 궁금한 시술에 대해 편하게 질문해주세요.</p>
            <p className="mt-4 text-xs">예: "요즘 얼굴 탄력이 너무 떨어져서 고민인데, 어떤 시술이 좋을까요?"</p>
          </div>
        )}

        {conversation.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xl px-4 py-3 rounded-2xl ${msg.role === 'user' ? 'bg-primary text-foreground rounded-br-none' : 'bg-secondary text-foreground rounded-bl-none'}`}>
              <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
             <div className="max-w-xl px-4 py-3 rounded-2xl bg-secondary text-foreground rounded-bl-none flex items-center space-x-3">
               <Spinner />
               <span>답변을 생성 중입니다...</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 border-t border-border flex-shrink-0">
          <p className="text-sm text-destructive text-center">{error}</p>
        </div>
      )}
      
      <div className="p-4 border-t border-border flex-shrink-0">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="여기에 질문을 입력하세요..."
            className="flex-grow bg-secondary border border-border rounded-md px-4 py-2 text-foreground placeholder-gray-500 focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            disabled={isLoading}
            aria-label="Chat input"
          />
          <button
            type="submit"
            disabled={isLoading || !userInput.trim()}
            className="px-6 py-2 bg-primary rounded-md text-foreground font-semibold hover:bg-primary/90 disabled:bg-muted disabled:cursor-not-allowed"
          >
            전송
          </button>
        </form>
      </div>
    </div>
  );
};

export default AiConsultant;