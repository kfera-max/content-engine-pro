import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { ContentItem, ContentStatus, Prompt, Schedule, PromptCategory } from '../types';
import { generatePillarContent, generateDerivativeContent, generateTopicIdeas } from '../services/geminiService';
import { saveContentToNotion } from '../services/notionService';
import { publishContent } from '../services/publishingService';
import { logService } from '../services/logService';
import { LogLevel } from '../types';
import { useAuth } from './AuthContext';
import { useSettings } from './SettingsContext';

interface ContentEngineContextType {
  contentItems: ContentItem[];
  setContentItems: React.Dispatch<React.SetStateAction<ContentItem[]>>;
  selectedContent: ContentItem | null;
  isGenerating: boolean;
  error: string | null;
  handleGenerateContent: (topic: string, keywords: string, selectedPrompt: Prompt | undefined, scheduleTime: string | undefined, userId: string, interactivePrompt?: string) => Promise<void>;
  handleSelectContent: (item: ContentItem) => void;
  handleCloseModal: () => void;
  handleUpdateContentItem: (id: string, updatedFields: Partial<ContentItem>) => void;
  handleStatusChange: (id: string, newStatus: ContentStatus) => void;
  handleApprovePost: (id: string) => void;
  handleDeleteContent: (id: string) => void;
  runAutomatedSchedule: (schedule: Schedule) => Promise<void>;
}

const ContentEngineContext = createContext<ContentEngineContextType | undefined>(undefined);

export const ContentEngineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const { prompts, systemConfig, userConfigs, accounts, schedules } = useSettings();
  
  const [contentItems, setContentItems] = useLocalStorage<ContentItem[]>('cep-content-items-v2', []);
  const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdateContentItem = useCallback((id: string, updatedFields: Partial<ContentItem>) => {
      setContentItems(prevItems => prevItems.map(item => item.id === id ? { ...item, ...updatedFields } : item));
  }, [setContentItems]);

  const handleStatusChange = useCallback((id: string, newStatus: ContentStatus) => {
    setContentItems(prevItems => {
        const itemToUpdate = prevItems.find(item => item.id === id);
        if (itemToUpdate && itemToUpdate.status !== newStatus) {
            logService.log(LogLevel.INFO, `Content "${itemToUpdate.topic}" status changed from ${itemToUpdate.status} to ${newStatus}.`, { userId: currentUser?.id });
            return prevItems.map(item => item.id === id ? { ...item, status: newStatus } : item);
        }
        return prevItems;
    });
  }, [currentUser, setContentItems]);

  const getDerivativePrompts = useCallback((schedule?: Schedule) => {
      const getPrompt = (category: PromptCategory, scheduleId?: string, defaultId?: string) => {
          const promptId = scheduleId || defaultId;
          const foundPrompt = prompts.find(p => p.id === promptId);
          if (foundPrompt) return foundPrompt;
          return prompts.find(p => p.category === category);
      };

      const socialPrompt = getPrompt(PromptCategory.SOCIAL, schedule?.taskParams.socialPromptId, systemConfig.defaultSocialPromptId);
      const shortsPrompt = getPrompt(PromptCategory.SHORTS, schedule?.taskParams.shortsPromptId, systemConfig.defaultShortsPromptId);
      const imagePrompt = getPrompt(PromptCategory.IMAGE, schedule?.taskParams.imagePromptId, systemConfig.defaultImagePromptId);
      const naverPrompt = getPrompt(PromptCategory.NAVER, schedule?.taskParams.naverPromptId, systemConfig.defaultNaverPromptId);

      if (!socialPrompt || !shortsPrompt || !imagePrompt || !naverPrompt) {
          throw new Error(`Could not find required derivative prompts. Please configure default prompts in system settings.`);
      }
      return { socialPrompt, shortsPrompt, imagePrompt, naverPrompt };
  }, [prompts, systemConfig]);

  const handleGenerateContent = useCallback(async (
    topic: string, 
    keywords: string, 
    selectedPrompt: Prompt | undefined,
    scheduleTime: string | undefined,
    userId: string,
    interactivePrompt?: string,
  ): Promise<void> => {
    setIsGenerating(true);
    setError(null);

    if (!selectedPrompt) {
        setError("A writing style prompt must be selected.");
        setIsGenerating(false);
        return;
    }
    
    try {
      let coreTopic = keywords ? `${topic} (Keywords: ${keywords})` : topic;
      
      // Add interactive elements instruction if provided
      if (interactivePrompt && interactivePrompt.trim()) {
        coreTopic += `\n\n[Interactive Elements Required]: ${interactivePrompt}`;
      }
      
      const pillarContent = await generatePillarContent(coreTopic, selectedPrompt, userId);
      
      if (!pillarContent.wpContentHTML || !pillarContent.wpPostTitle) {
          throw new Error("Pillar content generation failed to return essential fields.");
      }

      const derivativePrompts = getDerivativePrompts();
      const derivativeContent = await generateDerivativeContent(pillarContent.wpContentHTML, pillarContent.wpPostTitle, userId, derivativePrompts);

      const newContentPackage = { ...pillarContent, ...derivativeContent, writingStyle: selectedPrompt.description };
      const status = scheduleTime ? ContentStatus.SCHEDULED : ContentStatus.WRITING;
      const newContentItem: ContentItem = {
        id: `cep-${Date.now()}`,
        topic: newContentPackage.wpPostTitle,
        originalTopic: topic,
        status: status,
        scheduledTime: scheduleTime ? new Date(scheduleTime).toISOString() : undefined,
        ...newContentPackage,
        publishedUrls: {},
        createdDate: new Date().toISOString(),
      };
      
      setContentItems(prev => [newContentItem, ...prev]);
      
      const userConfig = userConfigs[userId];
      if (userConfig) {
        await saveContentToNotion(newContentItem, userConfig, userId);
      }
      
      logService.log(LogLevel.INFO, `New content "${newContentPackage.wpPostTitle}" created with status: ${status}.`, { userId });
    } catch (err) {
      console.error("Error generating content:", err);
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(errorMessage);
      logService.log(LogLevel.ERROR, `Content generation failed: ${errorMessage}`, { userId });
    } finally {
      setIsGenerating(false);
    }
  }, [userConfigs, getDerivativePrompts, setContentItems]);
  
  const runAutomatedSchedule = useCallback(async (schedule: Schedule) => {
      logService.log(LogLevel.INFO, `Executing automated schedule: "${schedule.scheduleName}"`, { userId: schedule.userId });
      
      try {
          if (!schedule.tasks.includes('generate_pillar')) {
              logService.log(LogLevel.WARN, `Schedule "${schedule.scheduleName}" skipped: 'Pillar Content (Blog)' task is required as a base for generation.`, { userId: schedule.userId });
              return;
          }

          let topic: string;
          if (schedule.taskParams?.automatedKeywords) {
              topic = schedule.taskParams.automatedKeywords;
              logService.log(LogLevel.INFO, `Using specified keywords for topic: "${topic}"`, { userId: schedule.userId });
          } else {
              const ideas = await generateTopicIdeas(['AI 기술', '디지털 마케팅']);
              topic = ideas['AI 기술'][0] || 'Exploring the Future of AI';
              logService.log(LogLevel.INFO, `Generated new topic from trending categories: "${topic}"`, { userId: schedule.userId });
          }
          
          const blogPromptId = schedule.taskParams.blogPromptId || systemConfig.defaultBlogPromptId;
          const selectedPrompt = prompts.find(p => p.id === blogPromptId);
          if (!selectedPrompt) throw new Error("No blog prompt is configured for automated generation.");

          const pillarContent = await generatePillarContent(topic, selectedPrompt, schedule.userId);
          if (!pillarContent.wpContentHTML || !pillarContent.wpPostTitle) {
              throw new Error("Pillar content generation failed to return essential fields.");
          }

          const needsDerivatives = schedule.tasks.some(t => ['generate_social', 'generate_shorts', 'generate_images', 'generate_naver'].includes(t));
          let derivativeContent: Partial<ContentItem> = {};

          if (needsDerivatives) {
              const derivativePrompts = getDerivativePrompts(schedule);
              const fullDerivativePackage = await generateDerivativeContent(pillarContent.wpContentHTML, pillarContent.wpPostTitle, schedule.userId, derivativePrompts);
              if (schedule.tasks.includes('generate_social')) derivativeContent.snsContent = fullDerivativePackage.snsContent;
              if (schedule.tasks.includes('generate_shorts')) derivativeContent.shortsScripts = fullDerivativePackage.shortsScripts;
              if (schedule.tasks.includes('generate_images')) derivativeContent.imagePrompts = fullDerivativePackage.imagePrompts;
              if (schedule.tasks.includes('generate_naver')) derivativeContent.naverKnowledgeSets = fullDerivativePackage.naverKnowledgeSets;
          }

          const newContentPackage = {
              ...pillarContent,
              writingStyle: selectedPrompt.description,
              snsContent: derivativeContent.snsContent || { instagram: [], twitterX: [], tiktok: [] },
              shortsScripts: derivativeContent.shortsScripts || [],
              imagePrompts: derivativeContent.imagePrompts || [],
              naverKnowledgeSets: derivativeContent.naverKnowledgeSets || [],
          };

          const newContentItem: ContentItem = {
              id: `cep-${Date.now()}`,
              topic: newContentPackage.wpPostTitle,
              originalTopic: topic,
              status: ContentStatus.WRITING,
              ...newContentPackage,
              publishedUrls: {},
              createdDate: new Date().toISOString(),
          };

          setContentItems(prev => [newContentItem, ...prev]);
          logService.log(LogLevel.INFO, `Automated generation successful: "${newContentItem.topic}"`, { userId: schedule.userId });

          if (schedule.tasks.includes('publish_all')) {
              const targets = schedule.taskParams?.publishingTargets || [];
              if (targets.length === 0) {
                  logService.log(LogLevel.WARN, `Schedule "${schedule.scheduleName}" has 'publish' task but no targets.`, { userId: schedule.userId });
                  return;
              }
              
              const publishedUrls: Record<string, string> = {};
              for (const accountId of targets) {
                  const accountToUse = accounts.find(acc => acc.id === accountId);
                  if (accountToUse) {
                      try {
                          const url = await publishContent(newContentItem, accountToUse);
                          publishedUrls[accountId] = url;
                      } catch (e) {
                           logService.log(LogLevel.ERROR, `Automated publishing to ${accountToUse.platform} failed: ${(e as Error).message}`, { userId: schedule.userId });
                      }
                  }
              }
              
              handleUpdateContentItem(newContentItem.id, { publishedUrls });
              handleStatusChange(newContentItem.id, ContentStatus.PUBLISHED);
              logService.log(LogLevel.INFO, `Automated schedule "${schedule.scheduleName}" completed.`, { userId: schedule.userId });
          }
      } catch (error) {
          logService.log(LogLevel.ERROR, `Automated schedule "${schedule.scheduleName}" failed: ${(error as Error).message}`, { userId: schedule.userId });
      }
  }, [accounts, prompts, handleUpdateContentItem, handleStatusChange, systemConfig, getDerivativePrompts, setContentItems]);

  const handleSelectContent = useCallback((item: ContentItem) => {
    setSelectedContent(item);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedContent(null);
  }, []);
  
  const handleApprovePost = useCallback((id: string) => {
    handleStatusChange(id, ContentStatus.PUBLISHED);
    logService.log(LogLevel.INFO, `Scheduled content approved for publishing.`, { userId: currentUser?.id });
  }, [currentUser, handleStatusChange]);
  
  const handleDeleteContent = useCallback((id: string) => {
    const itemToDelete = contentItems.find(item => item.id === id);
    if (itemToDelete && window.confirm(`Are you sure you want to permanently delete "${itemToDelete.topic}"?`)) {
        setContentItems(prev => prev.filter(item => item.id !== id));
        logService.log(LogLevel.WARN, `Content deleted: "${itemToDelete.topic}"`, { userId: currentUser?.id });
    }
  }, [contentItems, setContentItems, currentUser?.id]);


  // Schedule check for ready-to-approve items
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      contentItems.forEach(item => {
        if (item.status === ContentStatus.SCHEDULED && item.scheduledTime && new Date(item.scheduledTime) <= now) {
          // Force re-render by creating a new array reference
          setContentItems(prev => [...prev]);
        }
      });
    }, 60 * 1000); // Check every minute
    return () => clearInterval(interval);
  }, [contentItems, setContentItems]);
  
  // Fully automated schedule runner
  useEffect(() => {
    const lastRanSchedules: Record<string, number> = {};
    const interval = setInterval(() => {
        schedules.forEach(schedule => {
            if (schedule.isActive && schedule.isFullyAutomated) {
                const lastRun = lastRanSchedules[schedule.id] || 0;
                // Using a longer interval for demo purposes to avoid rapid execution
                const twoMinutes = 2 * 60 * 1000; 
                if (Date.now() - lastRun > twoMinutes) {
                    lastRanSchedules[schedule.id] = Date.now();
                    runAutomatedSchedule(schedule);
                }
            }
        });
    }, 30 * 1000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [schedules, runAutomatedSchedule]);

  const value = {
      contentItems, setContentItems, selectedContent, isGenerating, error,
      handleGenerateContent, handleSelectContent, handleCloseModal,
      handleUpdateContentItem, handleStatusChange, handleApprovePost,
      handleDeleteContent, runAutomatedSchedule,
  };

  return (
    <ContentEngineContext.Provider value={value}>
      {children}
    </ContentEngineContext.Provider>
  );
};

export const useContentEngine = (): ContentEngineContextType => {
  const context = useContext(ContentEngineContext);
  if (context === undefined) {
    throw new Error('useContentEngine must be used within a ContentEngineProvider');
  }
  return context;
};