import React, { useEffect, useState } from 'react';
import type { LoadingState } from '../App';

interface LoadingSpinnerProps {
    state: NonNullable<LoadingState>;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ state }) => {
    const analyzingMessages = [
        "AI 컨설턴트가 데이터를 분석하고 있습니다...",
        "최적의 솔루션을 도출하는 중입니다...",
        "인사이트를 종합하여 리포트를 생성하고 있습니다...",
        "잠시만 기다려 주세요..."
    ];

    const [message, setMessage] = useState('');

    useEffect(() => {
        let interval: number | undefined;

        if (state === 'analyzing') {
            setMessage(analyzingMessages[0]);
            interval = window.setInterval(() => {
                setMessage(prev => {
                    const currentIndex = analyzingMessages.indexOf(prev);
                    const nextIndex = (currentIndex + 1) % analyzingMessages.length;
                    return analyzingMessages[nextIndex];
                });
            }, 3000);
        } else if (state === 'transcribing') {
            setMessage("음성 파일을 텍스트로 변환 중입니다...");
        }

        return () => {
            if (interval) {
                clearInterval(interval);
            }
        };
    }, [state]);

    return (
        <div className="flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-lg font-semibold text-slate-700 transition-opacity duration-500">{message}</p>
        </div>
    );
};