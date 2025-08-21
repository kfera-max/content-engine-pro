import React, { useState } from 'react';
import ConsultationInput from './business-components/ConsultationInput';
import AnalysisReport from './business-components/AnalysisReport';
import { Spinner } from '../../components/Spinner';
import { useAuth } from '../../contexts/AuthContext';
import { getBusinessAnalysis } from '../../services/geminiService';
import { logService } from '../../services/logService';
import { LogLevel } from '../../types';

const BusinessConsultantTab: React.FC = () => {
    const { currentUser } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [report, setReport] = useState<string | null>(null);

    const handleAnalysisRequest = async (inputText: string) => {
        setIsLoading(true);
        setError(null);
        setReport(null);

        try {
            const result = await getBusinessAnalysis(inputText, currentUser?.id);
            setReport(result);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
            setError(errorMessage);
            logService.log(LogLevel.ERROR, `Business Analysis Error: ${errorMessage}`, { userId: currentUser?.id });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-6">
             <div className="text-center">
                <h1 className="text-2xl font-bold text-foreground">Business Strategy Consultant</h1>
                <p className="text-muted-foreground mt-2">
                    Enter your business idea, problem, or question below. The AI consultant will provide a comprehensive analysis report.
                </p>
            </div>
            
            <ConsultationInput onSubmit={handleAnalysisRequest} isLoading={isLoading} />
            
            {isLoading && (
                <div className="flex flex-col items-center justify-center my-8 p-6 bg-card/50 rounded-lg">
                    <Spinner />
                    <p className="mt-4 text-lg text-muted-foreground animate-pulse">Generating analysis report...</p>
                </div>
            )}

            {error && (
                <div className="my-4 p-4 bg-destructive/10 border border-destructive/20 text-destructive-foreground rounded-lg">
                    <p className="font-bold">Analysis Failed</p>
                    <p>{error}</p>
                </div>
            )}

            {report && <AnalysisReport report={report} />}
        </div>
    );
};

export default BusinessConsultantTab;
