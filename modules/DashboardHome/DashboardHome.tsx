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
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-gray-700/60 bg-gradient-to-br from-brand.card to-brand.surface px-8 py-14 mb-12">
        <div className="max-w-4xl">
          <h1 className="text-[40px] sm:text-[52px] font-extrabold text-white leading-[1.1] tracking-tight" style={{fontFamily: "'Inter', 'Pretendard', system-ui, sans-serif"}}>
            Ship smarter with AI.
          </h1>
          <p className="mt-5 text-[18px] text-brand.text.secondary max-w-2xl">
            Generate content, analyze media, and launch faster with a unified, opinionated toolkit.
          </p>
          <div className="mt-7 flex gap-3">
            <a href="#" className="inline-flex items-center px-5 py-3 rounded-lg bg-brand.primary text-white font-semibold hover:bg-blue-600 transition-colors">Get Started</a>
            <a href="#" className="inline-flex items-center px-5 py-3 rounded-lg border border-gray-600 text-brand.text.secondary hover:bg-gray-800/60 transition-colors">View Demo</a>
          </div>
          <div className="mt-8 flex items-center gap-8 text-sm text-brand.text.muted">
            <div>Trusted by teams</div>
            <div className="h-4 w-px bg-gray-700"/>
            <div>Faster setup, fewer clicks</div>
          </div>
        </div>
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl"/>
      </section>
      
      {/* Trust Indicators */}
      <section className="mb-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">Trusted by teams worldwide</h2>
          <p className="text-brand-text-secondary">Join thousands of creators and marketers</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-brand-primary mb-1">10K+</div>
            <div className="text-sm text-brand-text-secondary">Active users</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-brand-primary mb-1">50K+</div>
            <div className="text-sm text-brand-text-secondary">Content pieces</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-brand-primary mb-1">99.9%</div>
            <div className="text-sm text-brand-text-secondary">Uptime</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-brand-primary mb-1">24/7</div>
            <div className="text-sm text-brand-text-secondary">Support</div>
          </div>
        </div>
      </section>

      <div className="text-center mb-12">
        <h2 className="text-4xl font-extrabold text-white tracking-tight sm:text-5xl">Welcome to AI Suite Pro</h2>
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
      
      {/* Pricing Section */}
      <section className="mt-16 mb-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">Simple, transparent pricing</h2>
          <p className="text-brand-text-secondary">Start free, scale as you grow</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <div className="p-6 border border-gray-700/60 rounded-xl bg-slate-800/40">
            <h3 className="text-lg font-semibold text-white mb-2">Starter</h3>
            <div className="text-3xl font-bold text-white mb-4">$0<span className="text-sm font-normal text-gray-400">/month</span></div>
            <ul className="space-y-2 text-sm text-brand-text-secondary mb-6">
              <li>✓ 10 content pieces/month</li>
              <li>✓ Basic AI models</li>
              <li>✓ Community support</li>
            </ul>
            <button className="w-full btn btn-outline">Get Started</button>
          </div>
          <div className="p-6 border border-brand-primary/60 rounded-xl bg-slate-800/40 relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-brand-primary text-white text-xs rounded-full">Most Popular</div>
            <h3 className="text-lg font-semibold text-white mb-2">Pro</h3>
            <div className="text-3xl font-bold text-white mb-4">$29<span className="text-sm font-normal text-gray-400">/month</span></div>
            <ul className="space-y-2 text-sm text-brand-text-secondary mb-6">
              <li>✓ Unlimited content</li>
              <li>✓ Advanced AI models</li>
              <li>✓ Priority support</li>
              <li>✓ Custom prompts</li>
            </ul>
            <button className="w-full btn btn-primary">Start Free Trial</button>
          </div>
          <div className="p-6 border border-gray-700/60 rounded-xl bg-slate-800/40">
            <h3 className="text-lg font-semibold text-white mb-2">Enterprise</h3>
            <div className="text-3xl font-bold text-white mb-4">Custom</div>
            <ul className="space-y-2 text-sm text-brand-text-secondary mb-6">
              <li>✓ Everything in Pro</li>
              <li>✓ Dedicated support</li>
              <li>✓ Custom integrations</li>
              <li>✓ SLA guarantee</li>
            </ul>
            <button className="w-full btn btn-outline">Contact Sales</button>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mb-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">Frequently Asked Questions</h2>
          <p className="text-brand-text-secondary">Everything you need to know</p>
        </div>
        <div className="max-w-3xl mx-auto space-y-4">
          {[
            {
              q: "How does the AI content generation work?",
              a: "Our AI analyzes your topic and creates comprehensive content packages including blog posts, social media content, and video scripts tailored to your brand voice."
            },
            {
              q: "Can I customize the AI's writing style?",
              a: "Yes, you can select from predefined styles or create custom prompts to match your brand's tone and voice perfectly."
            },
            {
              q: "What platforms do you support for publishing?",
              a: "We support WordPress, Notion, and direct API integrations. More platforms are being added regularly."
            },
            {
              q: "Is my content safe and private?",
              a: "Absolutely. We use enterprise-grade security and your content is never shared or used to train other models."
            }
          ].map((faq, i) => (
            <details key={i} className="group border border-gray-700/60 rounded-lg bg-slate-800/40">
              <summary className="px-6 py-4 cursor-pointer font-medium text-white hover:bg-slate-700/40 transition-colors">
                {faq.q}
              </summary>
              <div className="px-6 pb-4 text-brand-text-secondary">
                {faq.a}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
};

export default DashboardHome;