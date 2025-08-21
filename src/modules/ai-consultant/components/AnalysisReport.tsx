import React, { useState } from 'react';
import type { AnalysisReportData, Risk } from '../types';
import { 
    DefinitionIcon, SwotIcon, SolutionIcon, EffectsIcon, RiskIcon, ConsiderationsIcon, 
    CheckCircleIcon, ChartBarIcon, ArrowTrendingUpIcon, LightBulbIcon, ShieldExclamationIcon, 
    SparklesIcon, DownloadIcon 
} from './icons';

interface AnalysisReportProps {
    data: AnalysisReportData;
    onReset: () => void;
    transcribedText: string | null;
}

const SwotCard: React.FC<{ title: string; content: string; className: string }> = ({ title, content, className }) => (
    <div className={`p-4 rounded-lg ${className}`}>
        <h4 className="font-bold text-lg mb-1">{title}</h4>
        <p>{content}</p>
    </div>
);

export const AnalysisReport: React.FC<AnalysisReportProps> = ({ data, onReset, transcribedText }) => {
    const [activeSection, setActiveSection] = useState('problemDefinition');

    const sections = [
        { key: 'problemDefinition', title: data.problemDefinition.title, icon: <DefinitionIcon /> },
        { key: 'swotAnalysis', title: data.swotAnalysis.title, icon: <SwotIcon /> },
        { key: 'coreSolution', title: data.coreSolution.title, icon: <SolutionIcon /> },
        { key: 'expectedEffects', title: data.expectedEffects.title, icon: <EffectsIcon /> },
        { key: 'potentialRisks', title: data.potentialRisks.title, icon: <RiskIcon /> },
        { key: 'additionalConsiderations', title: data.additionalConsiderations.title, icon: <ConsiderationsIcon /> },
    ];

    const handleDownloadTranscript = () => {
        if (!transcribedText) return;
        const blob = new Blob([transcribedText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'transcribed_script.txt');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const renderContent = () => {
        switch (activeSection) {
            case 'problemDefinition':
                return (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                            <h3 className="font-bold text-blue-800 mb-2">핵심 문제점</h3>
                            <p className="text-slate-700">{data.problemDefinition.coreProblem}</p>
                        </div>
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                            <h3 className="font-bold text-green-800 mb-2">궁극적 목표</h3>
                            <p className="text-slate-700">{data.problemDefinition.ultimateGoal}</p>
                        </div>
                        <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                            <h3 className="font-bold text-yellow-800 mb-2">당면 과제</h3>
                            <p className="text-slate-700">{data.problemDefinition.currentChallenge}</p>
                        </div>
                    </div>
                );
            case 'swotAnalysis':
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-white">
                        <SwotCard title="Strength (강점)" content={data.swotAnalysis.strength} className="bg-green-500" />
                        <SwotCard title="Weakness (약점)" content={data.swotAnalysis.weakness} className="bg-red-500" />
                        <SwotCard title="Opportunity (기회)" content={data.swotAnalysis.opportunity} className="bg-blue-500" />
                        <SwotCard title="Threat (위협)" content={data.swotAnalysis.threat} className="bg-yellow-600" />
                    </div>
                );
            case 'coreSolution':
                return (
                    <div className="space-y-6">
                        {data.coreSolution.steps.map((step) => (
                            <div key={step.step} className="flex items-start space-x-4 p-4 bg-slate-100 rounded-lg">
                                <div className="flex-shrink-0 w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold text-xl">{step.step}</div>
                                <div>
                                    <h4 className="font-bold text-lg text-slate-800">{step.title}</h4>
                                    <p className="text-slate-600">{step.description}</p>
                                    {step.examples && (
                                        <div className="mt-3 bg-white p-3 rounded-md border border-slate-200">
                                            <h5 className="font-semibold text-sm text-blue-700 mb-2">대안 스크립트 예시</h5>
                                            <ul className="list-disc list-inside space-y-1 text-slate-600 text-sm">
                                                {step.examples.map((ex, i) => <li key={i}>{ex}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'expectedEffects':
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <h4 className="font-bold text-lg mb-3 flex items-center"><ChartBarIcon /> <span className="ml-2">정량적 효과</span></h4>
                            <ul className="space-y-2">
                                {data.expectedEffects.quantitative.map((effect, i) => (
                                    <li key={i} className="flex items-center text-slate-700"><ArrowTrendingUpIcon className="text-green-500" /> <span className="ml-2">{effect}</span></li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-bold text-lg mb-3 flex items-center"><LightBulbIcon /> <span className="ml-2">정성적 효과</span></h4>
                            <ul className="space-y-2">
                                {data.expectedEffects.qualitative.map((effect, i) => (
                                    <li key={i} className="flex items-center text-slate-700"><CheckCircleIcon className="text-blue-500" /> <span className="ml-2">{effect}</span></li>
                                ))}
                            </ul>
                        </div>
                    </div>
                );
            case 'potentialRisks':
                return (
                    <div className="space-y-4">
                        {data.potentialRisks.risks.map((item: Risk, i: number) => (
                            <div key={i} className="p-4 border-l-4 border-red-500 bg-red-50 rounded-r-lg">
                                <h4 className="font-bold text-red-800 flex items-center"><ShieldExclamationIcon /> <span className="ml-2">리스크: {item.risk}</span></h4>
                                <p className="text-slate-700 mt-2 ml-6"><strong>대응 방안:</strong> {item.countermeasure}</p>
                            </div>
                        ))}
                    </div>
                );
            case 'additionalConsiderations':
                 return (
                    <ul className="space-y-2">
                        {data.additionalConsiderations.points.map((point, i) => (
                            <li key={i} className="flex items-start text-slate-700 p-2 bg-slate-50 rounded-md">
                               <SparklesIcon className="text-indigo-500 mt-1" /> <span className="ml-2">{point}</span>
                            </li>
                        ))}
                    </ul>
                );
            default:
                return null;
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-4xl font-extrabold text-slate-800">비즈니스 솔루션 분석 리포트</h2>
                    <p className="text-slate-600 mt-2">AI 컨설턴트가 제안하는 종합적인 개선 전략입니다.</p>
                </div>
                {transcribedText && (
                    <button
                        onClick={handleDownloadTranscript}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition-colors duration-200 shadow-sm"
                    >
                        <DownloadIcon className="w-5 h-5" />
                        스크립트 다운로드
                    </button>
                )}
            </div>
            
            <div className="flex flex-col md:flex-row gap-8">
                <nav className="w-full md:w-1/4">
                    <ul className="space-y-2 sticky top-8">
                        {sections.map(section => (
                            <li key={section.key}>
                                <button
                                    onClick={() => setActiveSection(section.key)}
                                    className={`w-full flex items-center space-x-3 p-3 rounded-lg text-left transition-colors duration-200 ${
                                        activeSection === section.key
                                            ? 'bg-blue-100 text-blue-700 font-bold shadow'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                >
                                    <div className="w-6 h-6 flex-shrink-0 text-blue-600">{section.icon}</div>
                                    <span>{section.title}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </nav>
                
                <main className="w-full md:w-3/4">
                    <div className="bg-white p-6 rounded-xl shadow-lg min-h-[400px]">
                        {renderContent()}
                    </div>
                </main>
            </div>

            <div className="text-center pt-8">
                 <button
                    onClick={onReset}
                    className="px-8 py-3 bg-slate-600 text-white font-bold rounded-lg hover:bg-slate-700 transition-colors duration-300"
                >
                    새로운 분석 시작하기
                </button>
            </div>
        </div>
    );
};