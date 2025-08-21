import { LogLevel, SystemConfig } from '../../types';
import { logService } from '../logService';
import { generateContentWithFallback } from './core';
import { queryDatabase } from '../notionService';

// Function to safely stringify objects with nested structures for the prompt
const safeStringify = (obj: any, indent = 2): string => {
    try {
        return JSON.stringify(obj, null, indent);
    } catch (e) {
        return "Could not stringify object";
    }
};

export const getAiConsultantResponse = async (query: string, systemConfig: SystemConfig, userId?: string): Promise<string> => {
  logService.log(LogLevel.INFO, `[AI Consultant] Preparing response for query: "${query}"`, { userId });

  let knowledgeBaseContent = '';
  // Fetch from Notion if configured
  if (systemConfig.aiConsultantNotionApiKey && systemConfig.aiConsultantNotionDatabaseId) {
    try {
      logService.log(LogLevel.INFO, `[AI Consultant] Querying Notion knowledge base...`, { userId });
      const results = await queryDatabase(systemConfig.aiConsultantNotionApiKey, systemConfig.aiConsultantNotionDatabaseId);
      // Extract text from Notion page properties (assuming 'Name' title and a 'Content' rich_text property)
      const notionDocs = results.map(page => {
          const title = page.properties.Name?.title?.[0]?.text?.content || '';
          const content = page.properties.Content?.rich_text?.[0]?.text?.content || '';
          return `### ${title}\n${content}`;
      }).join('\n\n---\n\n');
      
      if (notionDocs) {
          knowledgeBaseContent = `
## DYNAMIC KNOWLEDGE BASE (Source: Notion - Highest Priority)
${notionDocs}
---
`;
      }
      logService.log(LogLevel.INFO, `[AI Consultant] Successfully fetched ${results.length} documents from Notion.`, { userId });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown Notion error';
        logService.log(LogLevel.ERROR, `[AI Consultant] Failed to fetch from Notion DB. Error: ${errorMessage}`, { userId });
        // Do not throw, proceed without Notion data
    }
  }

  const fixedInfo = systemConfig.aiConsultantFixedInfo || {};
  
  const fullPrompt = `
    ${systemConfig.aiConsultantSystemPrompt}
    
    ${knowledgeBaseContent}
    
    ## FIXED INFORMATION (Source: System Settings - Use for direct questions about the clinic)
    ${safeStringify(fixedInfo)}
    ---
    
    **고객 문의:** "${query}"
  `;

  try {
    logService.log(LogLevel.INFO, `[AI Consultant] Sending query to Gemini...`, { userId });
    const response = await generateContentWithFallback({
      contents: fullPrompt,
      config: {
        tools: [{googleSearch: {}}], // Enable web search for supplementary info
        temperature: 0.5,
      },
    });

    const text = response.text;
    logService.log(LogLevel.INFO, `[AI Consultant] Received response from Gemini.`, { userId });
    return text;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logService.log(LogLevel.ERROR, `[AI Consultant] Failed to get response. Error: ${errorMessage}`, { userId });
    throw new Error(`AI 상담사로부터 답변을 받는 데 실패했습니다. 잠시 후 다시 시도해주세요. Details: ${errorMessage}`);
  }
};
