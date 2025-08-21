import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ConsultationInput } from './components/ConsultationInput';
import { AnalysisReport } from './components/AnalysisReport';
import { LoadingSpinner } from './components/LoadingSpinner';
import { ErrorMessage } from './components/ErrorMessage';
import { transcribeAudio, generateAnalysisFromText, AnalysisInput } from './services/geminiService';
import { HistoryPanel } from './components/HistoryPanel';
import { TranscriptionReview } from './components/TranscriptionReview';
import type { AnalysisReportData, HistoryItem } from './types';

export type LoadingState = 'transcribing' | 'analyzing' | null;

const App: React.FC = () => {
    const [analysisData, setAnalysisData] = useState<AnalysisReportData | null>(null);
    const [transcribedText, setTranscribedText] = useState<string | null>(null);
    const [loadingState, setLoadingState] = useState<LoadingState>(null);
    const [error, setError] = useState<string | null>(null);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
    const [textToReview, setTextToReview] = useState<string | null>(null);

    useEffect(() => {
        try {
            const storedHistory = localStorage.getItem('analysisHistory');
            if (storedHistory) {
                setHistory(JSON.parse(storedHistory));
            }
        } catch (e) {
            console.error("Failed to load history from localStorage", e);
            localStorage.removeItem('analysisHistory');
        }
    }, []);

    const saveHistory = (newHistory: HistoryItem[]) => {
        setHistory(newHistory);
        try {
            localStorage.setItem('analysisHistory', JSON.stringify(newHistory));
        } catch (e) {
            console.error("Failed to save history to localStorage", e);
        }
    };
    
    const runAnalysis = async (text: string, isTranscribed: boolean) => {
        try {
            const data = await generateAnalysisFromText(text, (state) => setLoadingState(state));

            const newHistoryItem: HistoryItem = {
                id: `hist_${Date.now()}`,
                timestamp: new Date().toISOString(),
                summary: data.problemDefinition.coreProblem,
                analysisData: data,
                transcribedText: isTranscribed ? text : null,
            };

            const updatedHistory = [newHistoryItem, ...history];
            saveHistory(updatedHistory);

            setAnalysisData(data);
            setTranscribedText(isTranscribed ? text : null);
            setActiveHistoryId(newHistoryItem.id);
        } catch (err) {
            console.error(err);
            setError('분석 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
        } finally {
            setLoadingState(null);
            setTextToReview(null);
        }
    };
    
    const handleAnalysis = async (consultationInput: AnalysisInput) => {
        setLoadingState('analyzing');
        setError(null);
        setAnalysisData(null);
        setTranscribedText(null);
        setTextToReview(null);
        setActiveHistoryId(null);
        
        try {
            if (typeof consultationInput === 'string') {
                await runAnalysis(consultationInput, false);
            } else {
                const script = await transcribeAudio(consultationInput, (state) => setLoadingState(state));
                setTextToReview(script);
                setLoadingState(null);
            }
        } catch (err) {
            console.error(err);
             if (err instanceof Error && err.message.includes('transcribe')) {
                setError('음성 파일 처리 중 오류가 발생했습니다. 파일이 유효한지 확인해 주세요.');
            } else {
                setError('분석 준비 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
            }
            setLoadingState(null);
        }
    };
    
    const handleContinueAnalysis = (editedText: string) => {
        setLoadingState('analyzing');
        setError(null);
        runAnalysis(editedText, true);
    };

    const handleReset = () => {
        setAnalysisData(null);
        setError(null);
        setLoadingState(null);
        setTranscribedText(null);
        setActiveHistoryId(null);
        setTextToReview(null);
    };
    
    const handleLoadFromHistory = (item: HistoryItem) => {
        setAnalysisData(item.analysisData);
        setTranscribedText(item.transcribedText);
        setActiveHistoryId(item.id);
        setError(null);
        setLoadingState(null);
        setTextToReview(null);
    };

    const handleClearHistory = () => {
        saveHistory([]);
        handleReset();
    };

    const isLoading = loadingState !== null;
    const showReport = analysisData !== null;
    const showReview = textToReview !== null && !showReport && !isLoading && !error;
    const showInput = !showReport && !isLoading && !error && !showReview;

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
            <Header />
            <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-8">
                    <HistoryPanel 
                        history={history}
                        activeId={activeHistoryId}
                        onLoad={handleLoadFromHistory}
                        onClear={handleClearHistory}
                    />
                    <main>
                        {showInput && <ConsultationInput onAnalyze={handleAnalysis} isLoading={isLoading} />}
                        {showReview && (
                            <TranscriptionReview
                                initialText={textToReview!}
                                onConfirm={handleContinueAnalysis}
                                onCancel={handleReset}
                                isAnalyzing={loadingState === 'analyzing'}
                            />
                        )}
                        {loadingState && !showReview && <LoadingSpinner state={loadingState} />}
                        {error && <ErrorMessage message={error} onRetry={handleReset} />}
                        {showReport && (
                            <AnalysisReport 
                                data={analysisData} 
                                onReset={handleReset} 
                                transcribedText={transcribedText} 
                            />
                        )}
                    </main>
                </div>
            </div>
             <footer className="text-center py-4 text-sm text-slate-500">
                <p>&copy; 2024 AI Business Consultant. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default App;