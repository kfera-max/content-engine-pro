
import React from 'react';

interface ErrorMessageProps {
    message: string;
    onRetry: () => void;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ message, onRetry }) => {
    return (
        <div className="max-w-2xl mx-auto text-center bg-red-50 border border-red-200 p-8 rounded-xl shadow-md">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-red-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="mt-4 text-2xl font-bold text-red-800">오류 발생</h3>
            <p className="mt-2 text-slate-600">{message}</p>
            <button
                onClick={onRetry}
                className="mt-6 px-6 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors"
            >
                다시 시도하기
            </button>
        </div>
    );
};
