import React from 'react';
import { Message, MessageSender, MessageChannel } from '../types';
import { KakaoIcon, NaverIcon, InstagramIcon } from '../constants';

interface MessageBubbleProps {
  message: Message;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const { text, sender, timestamp, channel } = message;

  const isPatient = sender === MessageSender.PATIENT;
  const isBot = sender === MessageSender.BOT;

  const alignment = isPatient ? 'items-start' : 'items-end';
  const bubbleColor = isPatient ? 'bg-gray-700' : 'bg-gray-600';
  const bubbleOrder = isPatient ? '' : 'flex-row-reverse';

  const ChannelIcons: Record<MessageChannel, React.ReactNode> = {
    [MessageChannel.KAKAO]: <KakaoIcon className="w-4 h-4 text-yellow-400 fill-current" />,
    [MessageChannel.NAVER]: <NaverIcon className="w-4 h-4 text-green-400" />,
    [MessageChannel.INSTAGRAM]: <InstagramIcon className="w-4 h-4 text-pink-400" />,
    [MessageChannel.INTERNAL]: null,
  };

  return (
    <div className={`flex flex-col ${alignment}`}>
      <div className={`flex items-end space-x-2 max-w-lg ${bubbleOrder}`}>
        <div className={`px-4 py-3 rounded-xl ${bubbleColor}`}>
          <p className="text-sm text-gray-100 whitespace-pre-wrap">{text}</p>
        </div>
      </div>
       <div className={`flex items-center space-x-2 mt-1.5 px-1 ${isPatient ? 'justify-start' : 'justify-end'}`}>
         {isBot && <span className="text-xs font-bold text-cyan-400">BOT</span>}
         {isPatient && ChannelIcons[channel]}
         <p className="text-xs text-gray-500">{timestamp}</p>
      </div>
    </div>
  );
};

export default MessageBubble;