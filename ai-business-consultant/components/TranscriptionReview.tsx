import React, { useState } from 'react';

interface TranscriptionReviewProps {
    initialText: string;
    onConfirm: (editedText: string) => void;
    onCancel: () => void;
    isAnalyzing: boolean;
}

export const TranscriptionReview: React.FC<TranscriptionReviewProps> = ({ initialText, onConfirm, onCancel, isAnalyzing }) => {
    const [text, setText] = useState(initialText);

    const handleConfirm = () => {
        if (!isAnalyzing) {
            onConfirm(text);
        }
    };

    return (
        <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-lg animate-fade-in-up">
            <h2 className="text-3xl font-bold text-slate-800 mb-2">스크립트 검토 및 수정</h2>
            <p className="text-slate-600 mb-6">음성 인식이 정확하지 않은 경우, 아래 텍스트를 수정하여 분석의 정확도를 높일 수 있습니다.</p>
            
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full h-80 p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200 resize-y"
                placeholder="스크립트 내용..."
            />

            <div className="mt-6 flex justify-end space-x-4">
                <button
                    onClick={onCancel}
                    disabled={isAnalyzing}
                    className="px-6 py-2 bg-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-300 transition-colors disabled:opacity-50"
                >
                    취소
                </button>
                <button
                    onClick={handleConfirm}
                    disabled={isAnalyzing || !text.trim()}
                    className="px-8 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center min-w-[150px]"
                >
                    {isAnalyzing ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : '분석 계속하기'}
                </button>
            </div>
        </div>
    );
};
