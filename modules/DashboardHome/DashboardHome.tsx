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
    className={`bg-white/5 backdrop-blur-sm p-6 rounded-2xl border border-white/10 hover:border-${color}-500/40 hover:bg-white/10 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-xl group flex flex-col items-start text-left h-full`}
  >
    <div className={`p-3 rounded-xl bg-${color}-500/20 mb-4 group-hover:bg-${color}-500/30 transition-colors`}>
      {React.isValidElement<React.SVGProps<SVGSVGElement>>(icon) && React.cloneElement(icon, { className: `h-6 w-6 text-${color}-400` })}
    </div>
    <h3 className="font-semibold text-lg text-white mb-3 leading-tight">{title}</h3>
    <p className="text-gray-300 text-sm leading-relaxed flex-grow mb-4">{description}</p>
    <div className={`flex items-center text-xs font-medium text-${color}-400 group-hover:text-${color}-300 transition-colors`}>
      <span>Launch Tool</span>
      <svg className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </div>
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
      <section className="relative overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-blue-900/20 via-gray-900/40 to-purple-900/20 backdrop-blur-sm px-10 py-16 mb-16">
        <div className="relative z-10 max-w-4xl">
          <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight tracking-tight mb-6" style={{fontFamily: "'Inter', 'Pretendard', system-ui, sans-serif"}}>
            Ship smarter with AI.
          </h1>
          <p className="text-lg sm:text-xl text-gray-200 max-w-2xl mb-8 leading-relaxed">
            Generate content, analyze media, and launch faster with a unified, opinionated toolkit.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <a href="#" className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-all duration-200 hover:shadow-lg">
              Get Started
            </a>
            <a href="#" className="inline-flex items-center justify-center px-8 py-4 rounded-xl border-2 border-white/20 text-white hover:bg-white/10 transition-all duration-200">
              View Demo
            </a>
          </div>
          <div className="flex items-center gap-8 text-sm text-gray-300">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
              <span>Trusted by teams</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-400"></div>
              <span>Faster setup, fewer clicks</span>
            </div>
          </div>
        </div>
        <div className="absolute -right-32 -top-32 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl"/>
        <div className="absolute -left-32 -bottom-32 w-96 h-96 rounded-full bg-purple-500/20 blur-3xl"/>
      </section>
      
      {/* Trust Indicators */}
      <section className="mb-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-white mb-3">Trusted by teams worldwide</h2>
          <p className="text-gray-300">Join thousands of creators and marketers</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="text-3xl font-bold text-blue-400 mb-2">10K+</div>
            <div className="text-sm text-gray-300">Active users</div>
          </div>
          <div className="text-center p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="text-3xl font-bold text-blue-400 mb-2">50K+</div>
            <div className="text-sm text-gray-300">Content pieces</div>
          </div>
          <div className="text-center p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="text-3xl font-bold text-blue-400 mb-2">99.9%</div>
            <div className="text-sm text-gray-300">Uptime</div>
          </div>
          <div className="text-center p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className="text-3xl font-bold text-blue-400 mb-2">24/7</div>
            <div className="text-sm text-gray-300">Support</div>
          </div>
        </div>
      </section>

      <div className="text-center mb-12">
        <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">Welcome to AI Suite Pro</h2>
        <p className="text-gray-300 text-lg max-w-3xl mx-auto leading-relaxed">Your all-in-one platform for AI-powered productivity. Select a tool to get started.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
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
      <section className="mt-20 mb-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">Simple, transparent pricing</h2>
          <p className="text-gray-300 text-lg">Start free, scale as you grow</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="p-8 border border-white/10 rounded-3xl bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-all duration-300">
            <h3 className="text-xl font-semibold text-white mb-4">Starter</h3>
            <div className="text-4xl font-bold text-white mb-6">$0<span className="text-lg font-normal text-gray-400">/month</span></div>
            <ul className="space-y-3 text-sm text-gray-300 mb-8">
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                10 content pieces/month
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Basic AI models
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Community support
              </li>
            </ul>
            <button className="w-full btn btn-outline">Get Started</button>
          </div>
          <div className="p-8 border border-blue-500/50 rounded-3xl bg-blue-500/10 backdrop-blur-sm relative transform scale-105 hover:scale-110 transition-all duration-300">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-blue-600 text-white text-sm rounded-full font-medium">Most Popular</div>
            <h3 className="text-xl font-semibold text-white mb-4">Pro</h3>
            <div className="text-4xl font-bold text-white mb-6">$29<span className="text-lg font-normal text-gray-400">/month</span></div>
            <ul className="space-y-3 text-sm text-gray-300 mb-8">
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Unlimited content
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Advanced AI models
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Priority support
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Custom prompts
              </li>
            </ul>
            <button className="w-full btn btn-primary">Start Free Trial</button>
          </div>
          <div className="p-8 border border-white/10 rounded-3xl bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-all duration-300">
            <h3 className="text-xl font-semibold text-white mb-4">Enterprise</h3>
            <div className="text-4xl font-bold text-white mb-6">Custom</div>
            <ul className="space-y-3 text-sm text-gray-300 mb-8">
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Everything in Pro
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Dedicated support
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Custom integrations
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                SLA guarantee
              </li>
            </ul>
            <button className="w-full btn btn-outline">Contact Sales</button>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mb-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">Frequently Asked Questions</h2>
          <p className="text-gray-300 text-lg">Everything you need to know</p>
        </div>
        <div className="max-w-4xl mx-auto space-y-4">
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
            <details key={i} className="group border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-all duration-300">
              <summary className="px-6 py-5 cursor-pointer font-medium text-white hover:text-blue-400 transition-colors flex items-center justify-between">
                <span>{faq.q}</span>
                <svg className="w-5 h-5 transform group-open:rotate-180 transition-transform text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <div className="px-6 pb-5 text-gray-300 leading-relaxed border-t border-white/10 pt-4">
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