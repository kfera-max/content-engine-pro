import React from 'react';
import type { HistoryItem } from '../types';
import { HistoryIcon, TrashIcon } from './icons';

interface HistoryPanelProps {
    history: HistoryItem[];
    activeId: string | null;
    onLoad: (item: HistoryItem) => void;
    onClear: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, activeId, onLoad, onClear }) => {

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    };

    return (
        <aside className="bg-white p-6 rounded-xl shadow-lg h-full lg:sticky lg:top-8">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <HistoryIcon className="w-6 h-6 text-slate-500" />
                    분석 기록
                </h3>
                {history.length > 0 && (
                     <button
                        onClick={onClear}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        aria-label="전체 기록 삭제"
                    >
                        <TrashIcon className="w-5 h-5" />
                    </button>
                )}
            </div>
            {history.length === 0 ? (
                <div className="text-center py-10 px-4 bg-slate-50 rounded-lg">
                    <p className="text-slate-500">아직 분석 기록이 없습니다.</p>
                    <p className="text-sm text-slate-400 mt-1">분석을 시작하면 여기에 저장됩니다.</p>
                </div>
            ) : (
                <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2 -mr-2">
                    {history.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => onLoad(item)}
                            className={`w-full text-left p-3 rounded-lg transition-colors duration-200 ${
                                activeId === item.id 
                                    ? 'bg-blue-100 text-blue-800 shadow' 
                                    : 'hover:bg-slate-100'
                            }`}
                        >
                            <p className="font-semibold text-sm truncate">{item.summary}</p>
                            <p className="text-xs text-slate-500">{formatDate(item.timestamp)}</p>
                        </button>
                    ))}
                </div>
            )}
        </aside>
    );
};
