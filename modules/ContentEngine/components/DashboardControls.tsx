import React from 'react';
import { ContentStatus } from '../../../types';

interface DashboardControlsProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    statusFilter: string;
    onStatusFilterChange: (status: string) => void;
    view: 'board' | 'list';
    onViewChange: (view: 'board' | 'list') => void;
}

export const DashboardControls: React.FC<DashboardControlsProps> = ({
    searchQuery,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    view,
    onViewChange
}) => {
    return (
        <div className="mb-6 p-4 bg-gray-800/50 rounded-lg flex flex-col md:flex-row items-center gap-4">
            <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search by topic..."
                className="w-full md:w-1/3 bg-gray-700 border border-gray-600 rounded-md px-4 py-2 text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500"
            />
            <select
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                className="w-full md:w-auto bg-gray-700 border border-gray-600 rounded-md px-4 py-2 text-white focus:ring-2 focus:ring-blue-500"
            >
                <option value="All">All Statuses</option>
                {Object.values(ContentStatus).map(status => (
                    <option key={status} value={status}>{status}</option>
                ))}
            </select>
            <div className="ml-auto flex items-center bg-gray-700 rounded-md p-1">
                <button
                    onClick={() => onViewChange('board')}
                    className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${view === 'board' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-600'}`}
                >
                    Board
                </button>
                <button
                    onClick={() => onViewChange('list')}
                    className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${view === 'list' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-600'}`}
                >
                    List
                </button>
            </div>
        </div>
    );
};