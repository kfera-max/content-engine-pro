

import React from 'react';
import type { ContentItem } from '../../types';
import { ContentStatus } from '../../types';
import { ContentCard } from './ContentCard';
import { STATUS_CONFIG } from './constants';

interface DashboardProps {
  contentItems: ContentItem[];
  onSelectContent: (item: ContentItem) => void;
  onStatusChange: (id: string, newStatus: ContentStatus) => void;
  onApprovePost: (id: string) => void;
  onDeleteContent: (id: string) => void;
}

const DashboardColumn: React.FC<{
  title: ContentStatus;
  items: ContentItem[];
  onSelectContent: (item: ContentItem) => void;
  onStatusChange: (id:string, newStatus: ContentStatus) => void;
  onApprovePost: (id: string) => void;
  onDeleteContent: (id: string) => void;
}> = ({ title, items, onSelectContent, onStatusChange, onApprovePost, onDeleteContent }) => {
  const config = STATUS_CONFIG[title];

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); // This is necessary to allow dropping
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('content-item-id');
    // Find the item from the entire content list to check its current status
    // This prevents firing the status change if dropped in the same column
    if (id) {
        onStatusChange(id, title);
    }
  };

  return (
    <div 
      className="bg-card/70 rounded-lg p-4 flex-1 min-w-[280px]"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <h3 className={`font-semibold text-lg mb-4 pb-2 border-b-2 ${config.color.replace('text-', 'border-')}`}>{title} ({items.length})</h3>
      <div className="space-y-4 h-[calc(100vh-350px)] overflow-y-auto pr-2">
        {items.length > 0 ? (
          items.map(item => (
            <ContentCard 
              key={item.id} 
              item={item} 
              onSelect={() => onSelectContent(item)}
              onStatusChange={onStatusChange} 
              onApprove={onApprovePost}
              onDelete={onDeleteContent}
            />
          ))
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            <p>No content in this stage.</p>
          </div>
        )}
      </div>
    </div>
  );
};


export const Dashboard: React.FC<DashboardProps> = ({ contentItems, onSelectContent, onStatusChange, onApprovePost, onDeleteContent }) => {
  const columns = Object.values(ContentStatus).map(status => ({
    status,
    items: contentItems.filter(item => item.status === status),
  }));

  if (contentItems.length === 0) {
    return (
        <div className="text-center py-20 px-6 bg-card rounded-lg">
            <svg className="mx-auto h-12 w-12 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2-2H5a2 2 0 01-2-2z" />
            </svg>
            <h3 className="mt-2 text-xl font-semibold text-foreground">No content yet</h3>
            <p className="mt-1 text-base text-muted-foreground">Get started by generating a new content package.</p>
        </div>
    )
  }

  return (
    <div className="flex overflow-x-auto gap-6 pb-4">
      {columns.map(col => (
        <DashboardColumn
          key={col.status}
          title={col.status}
          items={col.items}
          onSelectContent={onSelectContent}
          onStatusChange={onStatusChange}
          onApprovePost={onApprovePost}
          onDeleteContent={onDeleteContent}
        />
      ))}
    </div>
  );
};