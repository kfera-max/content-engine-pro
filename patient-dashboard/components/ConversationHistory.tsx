import React, { useState, useRef, useEffect } from 'react';
import { Message, Patient } from '../types';
import MessageBubble from './MessageBubble';

interface ConversationHistoryProps {
  patient: Patient;
  messages: Message[];
  onSendMessage: (text: string) => void;
  t: (key: string) => string;
}

const ConversationHistory: React.FC<ConversationHistoryProps> = ({ patient, messages, onSendMessage, t }) => {
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    onSendMessage(newMessage);
    setNewMessage('');
  };

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* Header */}
      <header className="p-4 border-b border-gray-700 flex-shrink-0">
        <h2 className="text-xl font-semibold text-white">{patient.name}</h2>
        <p className="text-sm text-gray-400">{patient.id}</p>
      </header>

      {/* Message List */}
      <div className="flex-grow overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="p-4 border-t border-gray-700 flex-shrink-0">
        <form onSubmit={handleSubmit} className="flex space-x-3">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={t('typeMessagePlaceholder')}
            className="flex-grow bg-gray-700 rounded-md px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
          />
          <button
            type="submit"
            className="px-6 py-2 bg-teal-600 text-white font-semibold rounded-md hover:bg-teal-500 transition-colors duration-200 disabled:bg-gray-600 disabled:cursor-not-allowed"
            disabled={!newMessage.trim()}
          >
            {t('sendMessageButton')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ConversationHistory;