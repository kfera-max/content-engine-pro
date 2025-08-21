import React, { useState, useMemo } from 'react';
import { NewContentForm } from './NewContentForm';
import { DashboardBoard } from './DashboardBoard';
import { DashboardList } from './components/DashboardList';
import { DashboardControls } from './components/DashboardControls';
import { Spinner } from '../../components/Spinner';
import { useContentEngine } from '../../contexts/ContentEngineContext';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import type { ContentItem } from '../../types';

const ContentEngine: React.FC = () => {
  const { currentUser } = useAuth();
  const { settings, prompts } = useSettings();
  const {
    contentItems,
    isGenerating,
    error,
    handleGenerateContent,
    handleSelectContent,
    handleStatusChange,
    handleApprovePost,
    handleDeleteContent,
  } = useContentEngine();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [view, setView] = useState<'board' | 'list'>('board');
  const [sortConfig, setSortConfig] = useState<{ key: keyof ContentItem, direction: 'asc' | 'desc' }>({ key: 'createdDate', direction: 'desc' });
  
  // currentUser is guaranteed to be non-null when this component is rendered
  const currentUserSafe = currentUser!; 

  const filteredAndSortedItems = useMemo(() => {
    let items = contentItems
        .filter(item => item.topic.toLowerCase().includes(searchQuery.toLowerCase()))
        .filter(item => statusFilter === 'All' || item.status === statusFilter);

    // Sorting logic
    items.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];
        
        if (aValue === undefined || aValue < bValue) {
            return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (bValue === undefined || aValue > bValue) {
            return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
    });

    return items;
  }, [contentItems, searchQuery, statusFilter, sortConfig]);

  const handleSort = (key: keyof ContentItem) => {
    setSortConfig(prevConfig => ({
        key,
        direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc'
    }));
  };


  return (
    <>
      <NewContentForm
        onGenerate={handleGenerateContent}
        isLoading={isGenerating}
        enableScheduling={settings.enableScheduling}
        currentUser={currentUserSafe}
        prompts={prompts}
      />
      
      <DashboardControls
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        view={view}
        onViewChange={setView}
      />

      {isGenerating && (
        <div className="flex flex-col items-center justify-center my-8 p-6 bg-card/50 rounded-lg">
          <Spinner />
          <p className="mt-4 text-lg text-muted-foreground animate-pulse">AI is crafting your content package...</p>
          <p className="text-sm text-muted-foreground/70">This might take a moment. First, the pillar post is created, then derivative content.</p>
        </div>
      )}
      {error && (
        <div className="my-4 p-4 bg-destructive/20 border border-destructive text-destructive-foreground rounded-lg">
          <p className="font-bold">Generation Failed</p>
          <p>{error}</p>
        </div>
      )}

      {view === 'board' ? (
        <DashboardBoard
          contentItems={filteredAndSortedItems}
          onSelectContent={handleSelectContent}
          onStatusChange={handleStatusChange}
          onApprovePost={handleApprovePost}
          onDeleteContent={handleDeleteContent}
        />
      ) : (
        <DashboardList
          contentItems={filteredAndSortedItems}
          onSelectContent={handleSelectContent}
          onDeleteContent={handleDeleteContent}
          sortConfig={sortConfig}
          onSort={handleSort}
        />
      )}
    </>
  );
};

export default ContentEngine;