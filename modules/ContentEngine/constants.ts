
import { ContentStatus } from '../../types';

export const STATUS_CONFIG: Record<ContentStatus, { color: string; bgColor: string }> = {
  [ContentStatus.IDEA]: { color: 'text-blue-300', bgColor: 'bg-blue-900/50' },
  [ContentStatus.WRITING]: { color: 'text-yellow-300', bgColor: 'bg-yellow-900/50' },
  [ContentStatus.SCHEDULED]: { color: 'text-cyan-300', bgColor: 'bg-cyan-900/50' },
  [ContentStatus.PUBLISHED]: { color: 'text-green-300', bgColor: 'bg-green-900/50' },
  [ContentStatus.REPURPOSED]: { color: 'text-purple-300', bgColor: 'bg-purple-900/50' },
};