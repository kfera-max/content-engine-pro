import { Type } from "@google/genai";
import type { Prompt, PillarContentFields, DerivativeContentFields } from '../../types';
import { LogLevel } from '../../types';
import { logService } from '../logService';
import { generateContentWithFallback } from './core';

// --- STEP 1: Pillar Content Generation ---

const pillarContentSchema = {
  type: Type.OBJECT,
  properties: {
    wpPostTitle: { type: Type.STRING, description: "A catchy, SEO-optimized H1 title for the blog post." },
    wpSlug: { type: Type.STRING, description: "A URL-friendly slug for the post (e.g., 'how-to-fix-laptop-overheating'). Should be in English." },
    wpContentHTML: { type: Type.STRING, description: "A 2000+ word, SEO-optimized blog post in HTML format, written in Korean. Must include: Well-structured headings (<h2>, <h3>), styled boxes (<div class='info-box'>, <div class='warning-box'>), interactive elements (collapsible sections, tabs), tables with <thead> and proper styling classes, quotes with <blockquote>, lists with icons, and inline CSS for visual appeal. Include interactive JavaScript for quizzes or calculators where appropriate." },
    wpCategories: { type: Type.ARRAY, items: { type: Type.STRING }, description: "An array of 2-3 relevant blog post categories." },
    wpTags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "An array of 5-8 relevant blog post tags." },
    wpExcerpt: { type: Type.STRING, description: "A concise, compelling 1-2 sentence summary of the post for WordPress excerpts." },
    seoFocusKeyword: { type: Type.STRING, description: "The primary focus keyword for the article, derived from the topic." },
    seoMetaDescription: { type: Type.STRING, description: "A 160-character SEO meta description for search engine results." },
  },
  required: ["wpPostTitle", "wpSlug", "wpContentHTML", "wpCategories", "wpTags", "wpExcerpt", "seoFocusKeyword", "seoMetaDescription"],
};

export const generatePillarContent = async (topic: string, prompt: Prompt, userId: string): Promise<PillarContentFields> => {
  logService.log(LogLevel.INFO, `[Step 1/2] Starting PILLAR content generation for topic: "${topic}" with style: "${prompt.description}".`, { userId });

  const mainPrompt = `
    You are an AI-powered content creation engine named 'Content Engine Pro'.
    Your goal is to generate a comprehensive, SEO-optimized, and visually appealing blog post with interactive elements.

    Topic: "${topic}"
    Writing Style Instruction: "${prompt.promptText}"

    --- IMPORTANT HTML/CSS REQUIREMENTS ---
    1. Use styled div boxes with inline CSS for important information:
       - <div style="background: #e8f4f8; border-left: 4px solid #0073aa; padding: 15px; margin: 20px 0; border-radius: 5px;">💡 <strong>핵심 포인트:</strong> 내용...</div>
       - <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px;">⚠️ <strong>주의사항:</strong> 내용...</div>
       - <div style="background: #d4edda; border-left: 4px solid #28a745; padding: 15px; margin: 20px 0; border-radius: 5px;">✅ <strong>팁:</strong> 내용...</div>
    
    2. Create interactive quiz or checklist with JavaScript:
       - Include a simple interactive quiz or checklist relevant to the topic
       - Use inline <script> tags with event handlers
       - Example: Self-assessment quiz, feature comparison checklist, etc.
    
    3. Use visually appealing tables with styling:
       - <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
       - Style headers with background colors
       - Add hover effects where appropriate
    
    4. Include collapsible FAQ sections:
       - Use <details> and <summary> tags for expandable content
       - Style them for better visual appeal
    
    5. Add visual hierarchy with icons and emojis:
       - Use relevant emojis for list items and headings
       - Create visual breaks between sections
    
    6. Include a styled call-to-action box at the end:
       - Eye-catching design with background gradient
       - Clear action buttons with hover effects

    --- ACTION ---
    Generate all WordPress and SEO fields with the HTML content following the above requirements. The content must be comprehensive (2000+ words), written in Korean, and include at least one interactive element.
    Return everything in a single, valid JSON object that strictly adheres to the provided schema.
  `;
  
  try {
    const response = await generateContentWithFallback({
      contents: mainPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: pillarContentSchema,
        temperature: 0.7,
      },
    });

    const jsonText = response.text.trim();
    const parsedJson = JSON.parse(jsonText);

    if (!parsedJson.wpPostTitle || !parsedJson.wpContentHTML) {
      throw new Error("Generated pillar content is missing required WordPress fields.");
    }
    
    logService.log(LogLevel.INFO, `[Step 1/2] Successfully generated PILLAR content for topic: "${topic}".`, { userId });
    return parsedJson as PillarContentFields;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logService.log(LogLevel.ERROR, `[Step 1/2] Pillar content generation failed for topic: "${topic}". Error: ${errorMessage}`, { userId });
    throw new Error(`Failed to generate pillar content from AI. Details: ${errorMessage}`);
  }
};


// --- STEP 2: Derivative Content Generation ---

const derivativeContentSchema = {
  type: Type.OBJECT,
  properties: {
    imagePrompts: {
      type: Type.ARRAY,
      description: "An array of 3 highly detailed, cinematic image prompts (in English) that visually represent the tone and key sections of the blog post. Include negative prompts.",
      items: { type: Type.STRING },
    },
    snsContent: {
      type: Type.OBJECT,
      description: "For each platform (instagram, twitterX, tiktok), generate an array of 3 distinct posts by transforming the blog post's core message with different angles or highlights.",
      properties: {
        instagram: { type: Type.ARRAY, items: { type: Type.STRING } },
        twitterX: { type: Type.ARRAY, items: { type: Type.STRING } },
        tiktok: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
    },
    shortsScripts: {
      type: Type.ARRAY,
      description: "An array of 3 different concepts for a YouTube Short video script (under 60 seconds) based on the blog post. Each script should have a unique title and focus on a different interesting part (e.g., problem, solution, surprising fact).",
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                visual: { type: Type.STRING, description: "Detailed description of the on-screen visual for this scene, suitable for an image generator."},
                narration: { type: Type.STRING, description: "The voice-over or narration for this scene."}
              },
            }
          }
        },
      }
    },
    naverKnowledgeSets: {
        type: Type.ARRAY,
        description: "An array of 3 Question & Answer sets suitable for Naver Knowledge iN. The question should be something a user would search for, and the answer should be derived from the blog post.",
        items: {
            type: Type.OBJECT,
            properties: {
                question: { type: Type.STRING },
                answer: { type: Type.STRING }
            }
        }
    }
  },
  required: ["imagePrompts", "snsContent", "shortsScripts", "naverKnowledgeSets"],
};

interface DerivativePrompts {
  socialPrompt: Prompt;
  shortsPrompt: Prompt;
  imagePrompt: Prompt;
  naverPrompt: Prompt;
}

export const generateDerivativeContent = async (
    blogContentHTML: string, 
    blogTitle: string, 
    userId: string,
    prompts: DerivativePrompts
): Promise<DerivativeContentFields> => {
  logService.log(LogLevel.INFO, `[Step 2/2] Starting DERIVATIVE content generation for: "${blogTitle}".`, { userId });

  const mainPrompt = `
    You are an AI-powered content repurposing engine.
    Your task is to take a finished blog post and generate a complete package of derivative content for multi-platform distribution, following specific style guides.

    --- SOURCE OF TRUTH (Do not use any other information) ---
    Blog Post Title: "${blogTitle}"
    Blog Post Content (HTML):
    """
    ${blogContentHTML}
    """
    --- END OF SOURCE ---

    --- STYLE GUIDES & INSTRUCTIONS ---
    Analyze the provided blog post and generate the following assets:

    1.  **snsContent:** 
        - **Style Guide:** "${prompts.socialPrompt.promptText}"
        - **Action:** Following the style guide, create an array of 3 unique posts for each platform (Instagram, X, TikTok). Each post should highlight a different key point or use a different tone based on the source content.

    2.  **shortsScripts:** 
        - **Style Guide:** "${prompts.shortsPrompt.promptText}"
        - **Action:** Following the style guide, create an array of 3 distinct YouTube Shorts scripts. Each script must have a unique concept and title, focusing on different engaging aspects of the blog post.

    3.  **imagePrompts:** 
        - **Style Guide:** "${prompts.imagePrompt.promptText}"
        - **Action:** Following the style guide, create an array of 3 detailed image prompts (in English) that capture the essence of the blog post.

    4.  **naverKnowledgeSets:** 
        - **Style Guide:** "${prompts.naverPrompt.promptText}"
        - **Action:** Following the style guide, create an array of 3 Question & Answer pairs. The questions should be phrased as if a real user is asking on Naver Knowledge iN, and the answers should be helpful summaries extracted from the blog post.

    --- OUTPUT REQUIREMENTS ---
    Return everything in a single, valid JSON object that strictly adheres to the provided schema.
  `;

  try {
    const response = await generateContentWithFallback({
      contents: mainPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: derivativeContentSchema,
        temperature: 0.8,
      },
    });

    const jsonText = response.text.trim();
    const parsedJson = JSON.parse(jsonText);

    logService.log(LogLevel.INFO, `[Step 2/2] Successfully generated DERIVATIVE content for: "${blogTitle}".`, { userId });
    return parsedJson as DerivativeContentFields;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logService.log(LogLevel.ERROR, `[Step 2/2] Derivative content generation failed for: "${blogTitle}". Error: ${errorMessage}`);
    throw new Error(`Failed to generate derivative content from AI. Details: ${errorMessage}`);
  }
};


export const generateTopicIdeas = async (categories: string[]): Promise<Record<string, string[]>> => {
    const prompt = `
      # MISSION
      You are a professional content strategist and SEO expert with a deep understanding of multiple fields. Based on a list of seed keywords (categories), you must propose 5 diverse and creative blog topics (titles) for EACH category that address the real questions of potential customers semantically related to the keyword.
      
      # WORKFLOW FOR EACH KEYWORD
      1.  **Analyze Keyword:** Define the main sub-categories and related concepts for the given seed keyword. (e.g., for '레이저' -> pigment treatment, pores/scars, lifting, collagen, downtime, etc.)
      2.  **Infer User Intent:** What are people searching for this keyword REALLY curious about? (Problems, expected results, side effects, costs, comparisons with other treatments, etc.)
      3.  **Generate Diverse Topics:** Combine the analyzed concepts and intent to create titles in various formats. **Crucially, do not repetitively use the seed keyword in every title.** (e.g., for '리프팅', suggest "Inmode vs. Ultherapy, which lifting laser is perfect for my face shape?" or "That deepening smile line, is filler the right answer?")

      # INPUT
      Categories: ${JSON.stringify(categories)}
      
      # OUTPUT
      Return a single, valid JSON object. The keys of this object should be the exact category strings from the input. The value for each key should be an array of exactly 5 creative blog topic strings in Korean.
    `;
    
    try {
        const response = await generateContentWithFallback({
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: categories.reduce((acc, category) => {
                        acc[category] = {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        };
                        return acc;
                    }, {} as Record<string, any>),
                }
            }
        });
        const jsonText = response.text.trim();
        return JSON.parse(jsonText);
    } catch (error) {
        console.error('Failed to generate topic ideas:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error during topic generation.';
        // Re-throw the error so the UI layer can handle it and display a message.
        throw new Error(`Failed to generate topic ideas from AI. Details: ${errorMessage}`);
    }
};

export const generateTrendingTopics = async (count: number, category?: string): Promise<string[]> => {
    const categoryInstruction = category
        ? `The topics MUST be strictly within the '${category}' category.`
        : "The topics should be general and cover a wide range of popular interests.";

    const prompt = `
        You are a real-time SEO and trend analysis expert with access to the latest search data.
        Your mission is to identify currently trending search keywords in South Korea that have high potential for blog content.

        # INSTRUCTIONS
        1.  Generate a list of the top ${count} trending search keywords.
        2.  ${categoryInstruction}
        3.  The keywords should be concise, relevant, and represent what people are actively searching for right now.
        4.  Provide the output in Korean.

        # OUTPUT FORMAT
        Return a single, valid JSON object with a key "topics" which is an array of ${count} strings.
        Example: { "topics": ["keyword1", "keyword2", ...] }
    `;

    try {
        const response = await generateContentWithFallback({
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        topics: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        }
                    }
                },
                temperature: 0.5,
            }
        });
        const jsonText = response.text.trim();
        const parsedJson = JSON.parse(jsonText);
        return parsedJson.topics || [];
    } catch (error) {
        console.error(`Failed to generate trending topics for category '${category}':`, error);
        const fallbackCategory = category ? category.split(' ')[0] : 'General';
        return Array.from({ length: count }, (_, i) => `${fallbackCategory} Topic Idea ${i + 1} (Fallback)`);
    }
};

const fetchGoogleTrendsKeywords = async (category?: string): Promise<string[]> => {
    const categoryInstruction = category
        ? `The queries MUST be strictly within the '${category}' category.`
        : "The queries should cover a wide range of popular interests.";

    const prompt = `
        Act as a trend analyst with access to the latest Google Trends data for South Korea.
        Identify the top 10 most significant and rapidly rising search queries from the last 24 hours.
        ${categoryInstruction}
        These should be raw, impactful keywords.
        Return the result as a JSON object with a single key "keywords" containing an array of 10 strings.
    `;
    try {
        const response = await generateContentWithFallback({
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        keywords: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        }
                    }
                }
            }
        });
        const jsonText = response.text.trim();
        return JSON.parse(jsonText).keywords || [];
    } catch (error) {
        console.error(`Failed to fetch Google Trends keywords from AI for category '${category}':`, error);
        const fallbackKeywords = category === '미용의료'
            ? ["리프팅 시술", "피부과 추천", "필러 부작용"]
            : ["AI 기술 동향", "최신 스마트폰", "부동산 시장 전망"];
        return fallbackKeywords; // Fallback
    }
};

export const generateDerivedTrendingTopics = async (count: number, category?: string): Promise<string[]> => {
    // Step 1: Get the raw trending keywords
    const trendKeywords = await fetchGoogleTrendsKeywords(category);

    if (trendKeywords.length === 0) {
        return Array.from({ length: count }, (_, i) => `인기 토픽 ${i + 1} (Fallback)`);
    }

    // Step 2: Use those keywords to generate derived blog topics
    const prompt = `
        You are an expert content strategist. I will provide you with a list of raw, trending keywords from Google Trends${category ? ` in the '${category}' category` : ''}.
        Your mission is to transform these keywords into ${count} compelling, creative, and actionable blog post titles in Korean.

        # INSTRUCTIONS
        1.  Analyze the provided keywords to understand the public's current interest.
        2.  Do NOT just repeat the keywords. Instead, expand on them, ask questions, or create titles that promise solutions or insights related to the trend.
        3.  Consider the user's search intent behind the keyword. Are they looking for information, a how-to guide, a comparison, or news?
        4.  The final titles should be engaging and make someone want to click and read.

        # TRENDING KEYWORDS (Source of Truth)
        ${JSON.stringify(trendKeywords)}

        # OUTPUT FORMAT
        Return a single, valid JSON object with a key "topics", which is an array of ${count} unique blog title strings in Korean.
    `;

    try {
        const response = await generateContentWithFallback({
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        topics: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        }
                    }
                },
                temperature: 0.9,
            }
        });
        const jsonText = response.text.trim();
        const parsedJson = JSON.parse(jsonText);
        return parsedJson.topics || [];
    } catch (error) {
        console.error(`Failed to generate derived trending topics for category '${category}':`, error);
        const fallbackCategory = category || '파생 트렌드';
        return Array.from({ length: count }, (_, i) => `${fallbackCategory} 토픽 ${i + 1} (Fallback)`);
    }
};

export const generateEvergreenTopics = async (count: number, category?: string): Promise<string[]> => {
    const categoryInstruction = category
        ? `The topics MUST be strictly within the '${category}' category.`
        : "The topics should be general and cover a wide range of timeless interests.";

    const prompt = `
        You are a world-class content strategist specializing in identifying "evergreen" topics.
        Your mission is to generate a list of ${count} timeless, foundational blog post topics that will remain relevant for years.

        # INSTRUCTIONS
        1.  The topics must address core questions, fundamental problems, and "how-to" guides that are always in demand.
        2.  Avoid topics tied to recent news, current trends, specific years, or fleeting events. Think long-term value.
        3.  For example, "How to build a budget" is evergreen, but "Best budget apps in 2024" is not.
        4.  ${categoryInstruction}
        5.  Provide the output as engaging blog titles in Korean.

        # OUTPUT FORMAT
        Return a single, valid JSON object with a key "topics" which is an array of ${count} unique strings.
        Example: { "topics": ["초보자를 위한 주식 투자 가이드", "효과적인 시간 관리 방법 10가지", ...] }
    `;

    try {
        const response = await generateContentWithFallback({
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        topics: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        }
                    }
                },
                temperature: 0.8,
            }
        });
        const jsonText = response.text.trim();
        const parsedJson = JSON.parse(jsonText);
        return parsedJson.topics || [];
    } catch (error) {
        console.error(`Failed to generate evergreen topics for category '${category}':`, error);
        const fallbackCategory = category || '에버그린';
        return Array.from({ length: count }, (_, i) => `${fallbackCategory} 토픽 ${i + 1} (Fallback)`);
    }
};