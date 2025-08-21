import React, { useState } from 'react';
import type { ContentItem, Platform, PlatformAccount } from '../../types';
import { ContentStatus } from '../../types';
import { WordpressIcon } from '../../components/icons/WordpressIcon';
import { InstagramIcon } from '../../components/icons/InstagramIcon';
import { YoutubeIcon } from '../../components/icons/YoutubeIcon';
import { generateImage } from '../../services/geminiService';
import { publishContent } from '../../services/publishingService';
import { Spinner } from '../../components/Spinner';
import { useContentEngine } from '../../contexts/ContentEngineContext';
import { useSettings } from '../../contexts/SettingsContext';

interface ContentModalProps {
  contentItem: ContentItem;
  onClose: () => void;
}

type Tab = 'Blog' | 'Publishing' | 'Social' | 'Video' | 'Images' | 'Naver';

const platformOptions: Platform[] = ['WordPress', 'Blogger', 'Tistory', 'Threads', 'X'];
type AutopostStatus = 'pending' | 'success' | 'error' | 'idle';

const TabButton: React.FC<{ active: boolean; onClick: () => void, children: React.ReactNode }> = ({ active, onClick, children }) => (
    <button
        onClick={onClick}
        className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
            active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary hover:text-secondary-foreground'
        }`}
    >
        {children}
    </button>
);

const MetadataRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div className="py-2 grid grid-cols-4">
        <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
        <dd className="mt-1 text-sm text-foreground sm:mt-0 sm:col-span-3">{children}</dd>
    </div>
);


export const ContentModal: React.FC<ContentModalProps> = ({ contentItem, onClose }) => {
  const { handleStatusChange, handleUpdateContentItem } = useContentEngine();
  const { accounts } = useSettings();
  
  const [activeTab, setActiveTab] = useState<Tab>('Blog');
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([]);
  const [isAutoposting, setIsAutoposting] = useState(false);
  const [autopostStatus, setAutopostStatus] = useState<Record<string, AutopostStatus>>({});
  const [imageStates, setImageStates] = useState<Record<string, { loading: boolean; error?: string }>>({});

  const handlePlatformToggle = (platform: Platform) => {
    setSelectedPlatforms(prev => 
        prev.includes(platform) ? prev.filter(p => p !== platform) : [...prev, platform]
    );
  };

  const handleAutopost = async () => {
    if (selectedPlatforms.length === 0) return;

    setIsAutoposting(true);
    const initialStatus = selectedPlatforms.reduce((acc, plat) => ({ ...acc, [plat]: 'pending' }), {});
    setAutopostStatus(initialStatus);

    const publishedUrls: Record<string, string> = { ...contentItem.publishedUrls };

    const publishingPromises = selectedPlatforms.map(async (platform) => {
        const accountToUse = accounts.find(acc => acc.platform === platform);
        
        if (!accountToUse) {
            console.error(`No account configured for ${platform}.`);
            setAutopostStatus(prev => ({ ...prev, [platform]: 'error' }));
            return;
        }

        try {
            const url = await publishContent(contentItem, accountToUse);
            publishedUrls[accountToUse.id] = url;
            setAutopostStatus(prev => ({ ...prev, [platform]: 'success' }));
        } catch (error) {
            console.error(`Failed to post to ${platform}:`, error);
            setAutopostStatus(prev => ({ ...prev, [platform]: 'error' }));
        }
    });

    await Promise.all(publishingPromises);
    
    handleUpdateContentItem(contentItem.id, { publishedUrls });
    handleStatusChange(contentItem.id, ContentStatus.PUBLISHED);
    setIsAutoposting(false);

    // Keep modal open to show results
  };
  
  const handleGenerateImage = async (prompt: string, type: 'main' | 'scene', scriptIndex?: number, sceneIndex?: number) => {
    const stateKey = type === 'main' ? prompt : `${contentItem.id}-script-${scriptIndex}-scene-${sceneIndex}`;
    setImageStates(prev => ({ ...prev, [stateKey]: { loading: true } }));
    try {
        const imageUrl = await generateImage(prompt);
        if (type === 'main') {
            const updatedImages = { ...(contentItem.generatedImages || {}), [prompt]: imageUrl };
            handleUpdateContentItem(contentItem.id, { generatedImages: updatedImages });
        } else if (type === 'scene' && scriptIndex !== undefined && sceneIndex !== undefined) {
            const updatedScripts = [...contentItem.shortsScripts];
            const updatedScenes = [...updatedScripts[scriptIndex].scenes];
            updatedScenes[sceneIndex].generatedImage = imageUrl;
            updatedScripts[scriptIndex] = { ...updatedScripts[scriptIndex], scenes: updatedScenes };
            handleUpdateContentItem(contentItem.id, { shortsScripts: updatedScripts });
        }
        setImageStates(prev => ({ ...prev, [stateKey]: { loading: false } }));
    } catch (error) {
        const message = error instanceof Error ? error.message : "An unknown error occurred.";
        setImageStates(prev => ({ ...prev, [stateKey]: { loading: false, error: message } }));
    }
  };

  const handleGenerateAllImages = () => {
      contentItem.imagePrompts.forEach(prompt => {
          if (!contentItem.generatedImages?.[prompt]) {
              handleGenerateImage(prompt, 'main');
          }
      });
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'Blog':
        return (
          <div className="prose prose-invert max-w-none prose-h2:text-2xl prose-h3:text-xl prose-a:text-primary">
            <h1 className="text-4xl font-extrabold text-foreground mb-4">{contentItem.wpPostTitle}</h1>
            <div dangerouslySetInnerHTML={{ __html: contentItem.wpContentHTML }} />
          </div>
        );
      case 'Publishing':
          return (
              <div className="space-y-8">
                  <div>
                      <h3 className="text-2xl font-bold mb-4 text-foreground">WordPress & SEO Details</h3>
                      <div className="bg-card rounded-lg p-4 divide-y divide-border">
                          <MetadataRow label="Post Title">{contentItem.wpPostTitle}</MetadataRow>
                          <MetadataRow label="Slug"><code className="text-sm bg-secondary px-2 py-1 rounded">{contentItem.wpSlug}</code></MetadataRow>
                          <MetadataRow label="Focus Keyword">{contentItem.seoFocusKeyword}</MetadataRow>
                          <MetadataRow label="Meta Description">{contentItem.seoMetaDescription}</MetadataRow>
                          <MetadataRow label="Excerpt">{contentItem.wpExcerpt}</MetadataRow>
                          <MetadataRow label="Categories">
                              <div className="flex flex-wrap gap-2">
                                  {contentItem.wpCategories.map(cat => <span key={cat} className="px-2 py-1 text-xs rounded-full bg-primary/20 text-primary">{cat}</span>)}
                              </div>
                          </MetadataRow>
                           <MetadataRow label="Tags">
                               <div className="flex flex-wrap gap-2">
                                  {contentItem.wpTags.map(tag => <span key={tag} className="px-2 py-1 text-xs rounded-full bg-secondary text-secondary-foreground">{tag}</span>)}
                              </div>
                          </MetadataRow>
                          <MetadataRow label="Writing Style"><span className="font-semibold text-accent">{contentItem.writingStyle}</span></MetadataRow>
                      </div>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold mb-4 text-foreground">Autoposting</h3>
                    <div className="bg-card rounded-lg p-4">
                        <p className="text-sm text-muted-foreground mb-4">Select the platforms you want to automatically publish this content to. This action will move the card to 'Published'.</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                           {platformOptions.map(platform => {
                               const status = autopostStatus[platform];
                               const isConfigured = accounts.some(acc => acc.platform === platform);
                               return (
                               <label key={platform} className={`flex items-center justify-between space-x-2 p-3 rounded-md transition-colors ${!isConfigured ? 'bg-secondary/50 cursor-not-allowed' : selectedPlatforms.includes(platform) ? 'bg-primary' : 'bg-secondary hover:bg-secondary/80 cursor-pointer'}`}>
                                   <div className="flex items-center space-x-2">
                                       <input type="checkbox"
                                              checked={selectedPlatforms.includes(platform)}
                                              onChange={() => handlePlatformToggle(platform)}
                                              disabled={!isConfigured || isAutoposting}
                                              className="form-checkbox bg-secondary border-border text-primary focus:ring-primary h-5 w-5 rounded disabled:opacity-50"
                                        />
                                        <span className={`font-medium ${!isConfigured && 'text-muted-foreground/50'}`}>{platform}</span>
                                   </div>
                                   {status === 'pending' && <Spinner />}
                                   {status === 'success' && <span className="text-success">✓</span>}
                                   {status === 'error' && <span className="text-destructive">✗</span>}
                               </label>
                           )})}
                        </div>
                        <button 
                            onClick={handleAutopost}
                            disabled={isAutoposting || selectedPlatforms.length === 0}
                            className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-success-foreground bg-success hover:bg-success/90 transition-transform disabled:bg-muted disabled:cursor-not-allowed"
                        >
                            {isAutoposting ? 'Publishing...' : `Publish to ${selectedPlatforms.length} Platform(s)`}
                        </button>
                    </div>
                  </div>
                  
                  {Object.keys(contentItem.publishedUrls).length > 0 && (
                      <div>
                          <h3 className="text-2xl font-bold mb-4 text-foreground">Published Links</h3>
                          <div className="bg-card rounded-lg p-4 space-y-2">
                              {Object.entries(contentItem.publishedUrls).map(([accountId, url]) => {
                                  const account = accounts.find(acc => acc.id === accountId);
                                  return (
                                      <div key={accountId} className="flex items-center justify-between bg-card/50 p-2 rounded-md">
                                          <span className="font-medium text-muted-foreground">{account ? account.platform : 'Unknown Platform'}</span>
                                          <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate ml-4 flex-1 text-right">
                                              {url}
                                          </a>
                                      </div>
                                  );
                              })}
                          </div>
                      </div>
                  )}

              </div>
          );
      case 'Social':
        return (
            <div className="space-y-8">
                <div>
                    <h3 className="flex items-center text-xl font-bold mb-3 text-foreground"><InstagramIcon className="mr-2 h-6 w-6" /> Instagram Posts</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {contentItem.snsContent.instagram.map((content, i) => (
                            <div key={`insta-${i}`} className="p-4 bg-card rounded-md">
                                <p className="text-sm font-semibold text-accent mb-1">Post #{i + 1}</p>
                                <p className="whitespace-pre-wrap">{content}</p>
                            </div>
                        ))}
                    </div>
                </div>
                <div>
                    <h3 className="flex items-center text-xl font-bold mb-3 text-foreground"><WordpressIcon className="mr-2 h-6 w-6 text-foreground" /> Twitter / X Posts</h3>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                         {contentItem.snsContent.twitterX.map((content, i) => (
                            <div key={`x-${i}`} className="p-4 bg-card rounded-md">
                                <p className="text-sm font-semibold text-accent mb-1">Post #{i + 1}</p>
                                <p className="whitespace-pre-wrap">{content}</p>
                            </div>
                        ))}
                    </div>
                </div>
                <div>
                    <h3 className="flex items-center text-xl font-bold mb-3 text-foreground"><YoutubeIcon className="mr-2 h-6 w-6" /> TikTok Posts</h3>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {contentItem.snsContent.tiktok.map((content, i) => (
                            <div key={`tiktok-${i}`} className="p-4 bg-card rounded-md">
                                <p className="text-sm font-semibold text-accent mb-1">Post #{i + 1}</p>
                                <p className="whitespace-pre-wrap">{content}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
      case 'Video':
        return (
            <div className="space-y-8">
                <h3 className="text-2xl font-bold text-foreground">YouTube Shorts Scripts</h3>
                {contentItem.shortsScripts.map((script, scriptIndex) => (
                    <div key={scriptIndex} className="p-4 bg-card/50 rounded-lg border border-border">
                        <h4 className="text-xl font-semibold mb-3 text-accent">Script #{scriptIndex + 1}: {script.title}</h4>
                        <div className="space-y-6">
                            {script.scenes.map((scene, sceneIndex) => {
                                const stateKey = `${contentItem.id}-script-${scriptIndex}-scene-${sceneIndex}`;
                                const imageState = imageStates[stateKey];
                                const generatedImage = scene.generatedImage;
                                return (
                                <div key={sceneIndex} className="p-4 bg-card rounded-lg grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="md:col-span-2">
                                        <p className="font-semibold text-primary">Scene {sceneIndex + 1}</p>
                                        <p><span className="font-medium text-muted-foreground">Visual:</span> {scene.visual}</p>
                                        <p><span className="font-medium text-muted-foreground">Narration:</span> {scene.narration}</p>
                                    </div>
                                    <div className="flex flex-col items-center justify-center">
                                       {generatedImage ? (
                                           <img src={generatedImage} alt={`Generated for scene ${sceneIndex + 1}`} className="w-40 h-40 object-cover rounded-md" />
                                       ) : imageState?.loading ? (
                                           <div className="w-40 h-40 bg-secondary rounded-md flex items-center justify-center"><Spinner /></div>
                                       ) : (
                                           <div className="w-40 h-40 bg-secondary rounded-md flex items-center justify-center text-center text-xs text-muted-foreground p-2">No image generated</div>
                                       )}
                                        <button
                                            onClick={() => handleGenerateImage(scene.visual, 'scene', scriptIndex, sceneIndex)}
                                            disabled={imageState?.loading}
                                            className="mt-2 w-full text-sm px-3 py-1.5 bg-primary hover:bg-primary/90 rounded-md transition-colors disabled:bg-muted"
                                        >
                                            {imageState?.loading ? 'Generating...' : 'Generate Image'}
                                        </button>
                                        {imageState?.error && <p className="text-xs text-destructive mt-1">{imageState.error}</p>}
                                    </div>
                                </div>
                            )})}
                        </div>
                    </div>
                ))}
            </div>
        );
      case 'Images':
        return (
            <div>
                 <div className="flex justify-between items-center mb-4">
                    <h3 className="text-2xl font-bold text-foreground">Image Generation Prompts</h3>
                    <button
                        onClick={handleGenerateAllImages}
                        className="px-4 py-2 bg-success hover:bg-success/90 rounded-md font-semibold text-sm"
                    >
                        Generate All
                    </button>
                </div>
                <div className="space-y-4">
                    {contentItem.imagePrompts.map((prompt, index) => {
                        const stateKey = prompt;
                        const imageState = imageStates[stateKey];
                        const generatedImage = contentItem.generatedImages?.[prompt];
                        return (
                            <div key={index} className="p-4 bg-card rounded-lg grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                <div className="md:col-span-2">
                                    <p className="font-semibold text-accent mb-2">Prompt {index + 1}</p>
                                    <p className="font-mono text-sm text-muted-foreground">{prompt}</p>
                                </div>
                                <div className="flex flex-col items-center justify-center">
                                    {generatedImage ? (
                                        <img src={generatedImage} alt={`Generated for prompt ${index + 1}`} className="w-40 h-40 object-cover rounded-md" />
                                    ) : imageState?.loading ? (
                                        <div className="w-40 h-40 bg-secondary rounded-md flex items-center justify-center"><Spinner /></div>
                                    ) : (
                                        <div className="w-40 h-40 bg-secondary rounded-md flex items-center justify-center text-center text-xs text-muted-foreground p-2">Click to generate image</div>
                                    )}
                                    <button
                                        onClick={() => handleGenerateImage(prompt, 'main')}
                                        disabled={imageState?.loading}
                                        className="mt-2 w-full text-sm px-3 py-1.5 bg-primary hover:bg-primary/90 rounded-md transition-colors disabled:bg-muted"
                                    >
                                        {imageState?.loading ? 'Generating...' : 'Generate'}
                                    </button>
                                    {imageState?.error && <p className="text-xs text-destructive mt-1">{imageState.error}</p>}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        );
      case 'Naver':
        return (
          <div>
            <h3 className="text-2xl font-bold mb-4 text-foreground">Naver 지식iN Q&A 세트</h3>
            <div className="space-y-6">
              {contentItem.naverKnowledgeSets.map((set, index) => (
                <div key={index} className="p-4 bg-card rounded-lg">
                  <div className="mb-3">
                    <p className="text-sm font-semibold text-success mb-1">질문 (Question) #{index + 1}</p>
                    <p className="text-lg font-medium">{set.question}</p>
                  </div>
                   <div>
                    <p className="text-sm font-semibold text-primary mb-1">답변 (Answer)</p>
                    <p className="whitespace-pre-wrap text-muted-foreground">{set.answer}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-background/70 z-30 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <header className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-xl font-bold truncate pr-4" title={contentItem.topic}>{contentItem.topic}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <nav className="p-2 border-b border-border flex space-x-1 sm:space-x-2 flex-wrap">
            <TabButton active={activeTab === 'Blog'} onClick={() => setActiveTab('Blog')}>Blog Post</TabButton>
            <TabButton active={activeTab === 'Publishing'} onClick={() => setActiveTab('Publishing')}>Publishing</TabButton>
            <TabButton active={activeTab === 'Social'} onClick={() => setActiveTab('Social')}>Social Media</TabButton>
            <TabButton active={activeTab === 'Video'} onClick={() => setActiveTab('Video')}>Shorts Scripts</TabButton>
            <TabButton active={activeTab === 'Images'} onClick={() => setActiveTab('Images')}>Image Prompts</TabButton>
            <TabButton active={activeTab === 'Naver'} onClick={() => setActiveTab('Naver')}>Naver 지식iN</TabButton>
        </nav>

        <div className="flex-1 overflow-y-auto p-6">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};