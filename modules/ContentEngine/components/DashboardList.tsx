import React from 'react';
import type { ContentItem } from '../../../types';
import { STATUS_CONFIG } from '../constants';
import { TrashIcon } from '../../../components/icons/TrashIcon';

interface DashboardListProps {
  contentItems: ContentItem[];
  onSelectContent: (item: ContentItem) => void;
  onDeleteContent: (id: string) => void;
  sortConfig: { key: keyof ContentItem, direction: 'asc' | 'desc' };
  onSort: (key: keyof ContentItem) => void;
}

const SortableHeader: React.FC<{
  label: string;
  sortKey: keyof ContentItem;
  sortConfig: { key: keyof ContentItem, direction: 'asc' | 'desc' };
  onSort: (key: keyof ContentItem) => void;
}> = ({ label, sortKey, sortConfig, onSort }) => {
  const isSorted = sortConfig.key === sortKey;
  const directionIcon = isSorted ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '';
  
  return (
    <th className="text-left p-3 font-semibold cursor-pointer" onClick={() => onSort(sortKey)}>
      {label} {directionIcon}
    </th>
  );
};

export const DashboardList: React.FC<DashboardListProps> = ({ contentItems, onSelectContent, onDeleteContent, sortConfig, onSort }) => {
    if (contentItems.length === 0) {
        return (
            <div className="text-center py-20 px-6 bg-gray-800 rounded-lg">
                <h3 className="mt-2 text-xl font-semibold text-white">No matching content found</h3>
                <p className="mt-1 text-base text-gray-400">Try adjusting your search or filter.</p>
            </div>
        )
    }

    return (
        <div className="bg-gray-800 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
                <thead className="bg-gray-700/50">
                    <tr>
                        <SortableHeader label="Topic" sortKey="topic" sortConfig={sortConfig} onSort={onSort} />
                        <th className="text-left p-3 font-semibold">Status</th>
                        <th className="text-left p-3 font-semibold">Writing Style</th>
                        <SortableHeader label="Created" sortKey="createdDate" sortConfig={sortConfig} onSort={onSort} />
                        <th className="text-center p-3 font-semibold">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {contentItems.map(item => {
                        const { color } = STATUS_CONFIG[item.status];
                        return (
                            <tr key={item.id} className="border-b border-gray-700 hover:bg-gray-700/30">
                                <td className="p-3 font-medium truncate max-w-xs" title={item.topic}>{item.topic}</td>
                                <td className="p-3">
                                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${STATUS_CONFIG[item.status].bgColor} ${color}`}>
                                        {item.status}
                                    </span>
                                </td>
                                <td className="p-3 text-gray-400 truncate max-w-xs" title={item.writingStyle}>{item.writingStyle}</td>
                                <td className="p-3 text-gray-400">{new Date(item.createdDate).toLocaleString()}</td>
                                <td className="p-3 text-center">
                                    <button onClick={() => onSelectContent(item)} className="text-blue-400 hover:underline text-xs font-bold mr-4">View</button>
                                    <button onClick={() => onDeleteContent(item.id)} className="p-1 text-gray-400 hover:text-red-400"><TrashIcon className="h-4 w-4"/></button>
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    );
};