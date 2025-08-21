import React from 'react';
import type { ContentItem } from '../../types';
import { ContentStatus } from '../../types';
import { STATUS_CONFIG } from './constants';
import { TrashIcon } from '../../components/icons/TrashIcon';

interface ContentCardProps {
  item: ContentItem;
  onSelect: () => void;
  onStatusChange: (id: string, newStatus: ContentStatus) => void;
  onApprove: (id: string) => void;
  onDelete: (id: string) => void;
}

export const ContentCard: React.FC<ContentCardProps> = ({ item, onSelect, onStatusChange, onApprove, onDelete }) => {
  const { color, bgColor } = STATUS_CONFIG[item.status];
  
  const nextStatusMap: Partial<Record<ContentStatus, ContentStatus>> = {
    [ContentStatus.IDEA]: ContentStatus.WRITING,
    [ContentStatus.WRITING]: ContentStatus.PUBLISHED,
    [ContentStatus.PUBLISHED]: ContentStatus.REPURPOSED,
  };
  const nextStatus = nextStatusMap[item.status];

  const previousStatusMap: Partial<Record<ContentStatus, ContentStatus>> = {
    [ContentStatus.REPURPOSED]: ContentStatus.PUBLISHED,
    [ContentStatus.PUBLISHED]: ContentStatus.WRITING,
    [ContentStatus.SCHEDULED]: ContentStatus.WRITING,
    [ContentStatus.WRITING]: ContentStatus.IDEA,
  };
  const previousStatus = previousStatusMap[item.status];

  const isReadyForApproval = item.status === ContentStatus.SCHEDULED && item.scheduledTime && new Date(item.scheduledTime) <= new Date();

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('content-item-id', item.id);
  };

  return (
    <div 
      className="bg-card border border-border rounded-lg shadow-md p-4 transition-all hover:border-blue-500 cursor-grab active:cursor-grabbing flex flex-col justify-between h-48"
      draggable="true"
      onDragStart={handleDragStart}
    >
      <div>
        <div className="flex justify-between items-start">
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${bgColor} ${color}`}>
              {isReadyForApproval ? 'Ready to Approve' : item.status}
            </span>
            <button 
                onClick={() => onDelete(item.id)}
                className="text-muted-foreground hover:text-destructive transition-colors"
                aria-label="Delete content"
            >
                <TrashIcon className="h-4 w-4" />
            </button>
        </div>
        <h4 className="font-bold text-lg mt-2 text-foreground truncate" title={item.topic}>{item.topic}</h4>
        <p className="text-sm text-muted-foreground mt-1 truncate" title={`Style: ${item.writingStyle}`}>
            Style: {item.writingStyle}
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          {item.status === ContentStatus.SCHEDULED && item.scheduledTime 
            ? `Scheduled: ${new Date(item.scheduledTime).toLocaleString()}`
            : `Created: ${new Date(item.createdDate).toLocaleString()}`
          }
        </p>
      </div>
      <div className="flex items-center justify-between mt-4">
        <button onClick={onSelect} className="text-sm text-primary hover:text-blue-300 font-medium">
          View Details
        </button>
        
        <div className="flex items-center space-x-2">
          {previousStatus && (
             <button 
              onClick={() => onStatusChange(item.id, previousStatus)}
              className="text-sm px-2 py-1 bg-secondary hover:bg-muted rounded-md transition-colors"
              title={`Move back to ${previousStatus}`}
            >
               ←
            </button>
          )}

          {isReadyForApproval ? (
            <button 
              onClick={() => onApprove(item.id)}
              className="text-sm px-3 py-1 bg-success hover:bg-success rounded-md transition-colors font-semibold animate-pulse"
            >
              Approve Post
            </button>
          ) : nextStatus ? (
            <button 
              onClick={() => onStatusChange(item.id, nextStatus)}
              className="text-sm px-3 py-1 bg-secondary hover:bg-secondary rounded-md transition-colors"
            >
              → {nextStatus}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};