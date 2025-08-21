import React from 'react';

interface AnalysisReportProps {
  report: string;
}

const AnalysisReport: React.FC<AnalysisReportProps> = ({ report }) => {
    return (
        <div className="p-6 bg-card border border-border rounded-xl shadow-lg">
            <div className="prose prose-invert max-w-none prose-h2:text-2xl prose-h3:text-xl prose-h3:text-primary prose-strong:text-foreground prose-li:marker:text-primary">
                 <pre className="whitespace-pre-wrap font-sans bg-transparent p-0">{report}</pre>
            </div>
        </div>
    );
};

export default AnalysisReport;
