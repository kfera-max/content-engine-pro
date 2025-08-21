import React from 'react';
import type { ActiveApp } from '../../types';
import { DocumentTextIcon } from '../../components/icons/DocumentTextIcon';
import { ChatBubbleIcon } from '../../components/icons/ChatBubbleIcon';
import { YoutubeIcon } from '../../components/icons/YoutubeIcon';
import { ChartBarIcon } from '../../components/icons/ChartBarIcon';
import { MegaphoneIcon } from '../../components/icons/MegaphoneIcon';
import { FilmIcon } from '../../components/icons/FilmIcon';
import { ClipboardListIcon } from '../../components/icons/ClipboardListIcon';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';


interface DashboardHomeProps {
  onNavigate: (app: ActiveApp) => void;
}

const DashboardCard: React.FC<{
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
  color: string;
}> = ({ title, description, icon, onClick, color }) => (
  <button
    onClick={onClick}
    className={`bg-gray-800 p-7 rounded-2xl border border-gray-700/70 hover:border-${color}-500/80 hover:bg-gray-800/60 transition-all transform hover:-translate-y-0.5 group flex flex-col items-start text-left h-full shadow-sm`}
  >
    <div className={`p-3.5 rounded-lg bg-${color}-500/10 border border-${color}-500/30 mb-5`}>
      {React.isValidElement<React.SVGProps<SVGSVGElement>>(icon) && React.cloneElement(icon, { className: `h-9 w-9 text-${color}-400` })}
    </div>
    <h3 className="font-bold text-[1.25rem] text-white mb-2.5 leading-tight">{title}</h3>
    <p className="text-gray-400 text-[0.93rem] leading-6 flex-grow">{description}</p>
    <span className={`mt-5 text-sm font-semibold text-${color}-400 group-hover:underline`}>
      Launch Tool →
    </span>
  </button>
);

const allModules: {
  id: ActiveApp;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}[] = [
  { id: 'content-engine', title: 'Content Engine', description: "Automate content creation from a single topic. Generate blog posts, social media content, video scripts, and more in one click.", icon: <DocumentTextIcon />, color: 'blue' },
  { id: 'ai-consultant', title: 'AI Consultant', description: "Engage with a specialized AI persona. Perfect for customer support, medical inquiries, or any expert consultation.", icon: <ChatBubbleIcon />, color: 'fuchsia' },
  { id: 'product-manager', title: 'Product Manager', description: "Transform a list of app features into a comprehensive development plan, including MVP, tech stack, and monetization strategy.", icon: <ClipboardListIcon />, color: 'indigo' },
  { id: 'youtube-analyzer', title: 'Youtube Analyzer', description: "Extract deep insights from any YouTube video. Get summaries, key takeaways, and transform videos into various content formats.", icon: <YoutubeIcon />, color: 'red' },
  { id: 'viral-shorts-generator', title: 'Viral Shorts Generator', description: "Create viral story-based YouTube shorts through a step-by-step conversational interface, from topic ideation to final images.", icon: <FilmIcon />, color: 'green' },
  { id: 'viral-marketing-shorts', title: 'Viral Marketing Shorts', description: "Instantly generate persuasive, ad-focused 'story' style shorts for a product or service using a proven marketing framework.", icon: <MegaphoneIcon />, color: 'pink' },
  { id: 'api-monitoring', title: 'API Monitoring', description: "Analyze API traffic and usage data to generate in-depth business intelligence reports with strategic recommendations.", icon: <ChartBarIcon />, color: 'amber' },
];


const DashboardHome: React.FC<DashboardHomeProps> = ({ onNavigate }) => {
  const { currentUser } = useAuth();
  const { systemConfig } = useSettings();
  
  const permittedModules = allModules.filter(module => 
    currentUser && systemConfig.permissions[currentUser.tier]?.includes(module.id)
  );

  return (
    <div>
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold text-white tracking-tight sm:text-5xl">Welcome to AI Suite Pro</h1>
        <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-400">Your all-in-one platform for AI-powered productivity. Select a tool to get started.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {permittedModules.map(module => (
          <DashboardCard
            key={module.id}
            title={module.title}
            description={module.description}
            icon={module.icon}
            onClick={() => onNavigate(module.id)}
            color={module.color}
          />
        ))}
      </div>
    </div>
  );
};

export default DashboardHome;