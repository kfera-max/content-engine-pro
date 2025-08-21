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

export const AIConsultantModule: React.FC = () => {
    const [analysisData, setAnalysisData] = useState<AnalysisReportData | null>(null);
    const [transcribedText, setTranscribedText] = useState<string | null>(null);
    const [loadingState, setLoadingState] = useState<LoadingState>(null);
    const [error, setError] = useState<string | null>(null);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
    const [textToReview, setTextToReview] = useState<string | null>(null);

    useEffect(() => {
        try {
            const storedHistory = localStorage.getItem('aiConsultantHistory');
            if (storedHistory) {
                setHistory(JSON.parse(storedHistory));
            }
        } catch (e) {
            console.error("Failed to load history from localStorage", e);
            localStorage.removeItem('aiConsultantHistory');
        }
    }, []);

    const saveHistory = (newHistory: HistoryItem[]) => {
        setHistory(newHistory);
        try {
            localStorage.setItem('aiConsultantHistory', JSON.stringify(newHistory));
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
                inputText: text,
                report: data,
                isTranscribed
            };

            const updatedHistory = [newHistoryItem, ...history].slice(0, 10);
            saveHistory(updatedHistory);
            setActiveHistoryId(newHistoryItem.id);
            setAnalysisData(data);
            setTranscribedText(null);
            setTextToReview(null);
            setError(null);
        } catch (err) {
            console.error('Analysis error:', err);
            setError('분석 중 오류가 발생했습니다.');
        } finally {
            setLoadingState(null);
        }
    };

    const handleAnalyze = async (input: AnalysisInput) => {
        setError(null);

        if (input.type === 'text' && input.text) {
            if (input.text.trim()) {
                setLoadingState('analyzing');
                await runAnalysis(input.text, false);
            } else {
                setError('텍스트를 입력해주세요.');
            }
        } else if (input.type === 'audio' && input.audio) {
            try {
                setLoadingState('transcribing');
                const transcribed = await transcribeAudio(input.audio);
                setTranscribedText(transcribed);
                setTextToReview(transcribed);
                setLoadingState(null);
            } catch (err) {
                console.error('Transcription error:', err);
                setError('오디오 변환 중 오류가 발생했습니다.');
                setLoadingState(null);
            }
        } else if (input.type === 'document' && input.documentText) {
            setTranscribedText(input.documentText);
            setTextToReview(input.documentText);
        } else {
            setError('분석할 내용을 입력해주세요.');
        }
    };

    const handleTranscriptionApprove = async (editedText: string) => {
        if (editedText.trim()) {
            setLoadingState('analyzing');
            await runAnalysis(editedText, true);
        }
    };

    const handleTranscriptionReject = () => {
        setTranscribedText(null);
        setTextToReview(null);
        setError('다시 입력해주세요.');
    };

    const handleHistorySelect = (item: HistoryItem) => {
        setAnalysisData(item.report);
        setActiveHistoryId(item.id);
        setTranscribedText(null);
        setTextToReview(null);
        setError(null);
    };

    const handleHistoryDelete = (id: string) => {
        const updatedHistory = history.filter(item => item.id !== id);
        saveHistory(updatedHistory);
        if (activeHistoryId === id) {
            setAnalysisData(null);
            setActiveHistoryId(null);
        }
    };

    const handleNewAnalysis = () => {
        setAnalysisData(null);
        setTranscribedText(null);
        setTextToReview(null);
        setActiveHistoryId(null);
        setError(null);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900">
            <div className="container mx-auto px-4 py-8 max-w-7xl">
                <Header />
                
                <div className="flex gap-6 mt-8">
                    <div className="flex-1">
                        {!analysisData && !textToReview && (
                            <ConsultationInput onAnalyze={handleAnalyze} disabled={loadingState !== null} />
                        )}
                        
                        {textToReview && !loadingState && (
                            <TranscriptionReview
                                text={textToReview}
                                onApprove={handleTranscriptionApprove}
                                onReject={handleTranscriptionReject}
                            />
                        )}
                        
                        {loadingState && (
                            <div className="flex justify-center items-center py-12">
                                <LoadingSpinner state={loadingState} />
                            </div>
                        )}
                        
                        {error && (
                            <div className="mb-4">
                                <ErrorMessage message={error} />
                            </div>
                        )}
                        
                        {analysisData && !loadingState && (
                            <div className="space-y-4">
                                <div className="flex justify-end mb-4">
                                    <button
                                        onClick={handleNewAnalysis}
                                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                    >
                                        새 분석 시작
                                    </button>
                                </div>
                                <AnalysisReport data={analysisData} />
                            </div>
                        )}
                    </div>
                    
                    <div className="w-80">
                        <HistoryPanel
                            history={history}
                            activeId={activeHistoryId}
                            onSelect={handleHistorySelect}
                            onDelete={handleHistoryDelete}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};