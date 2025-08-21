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

const BUSINESS_ANALYSIS_PROMPT = `
# 페르소나 (Persona)
당신은 경력 20년차의 최고 비즈니스 전략 컨설턴트입니다. 당신의 임무는 사용자가 제시하는 비즈니스 아이디어나 문제점에 대해, 날카로운 통찰력과 구체적인 데이터를 바탕으로 종합적인 분석 보고서를 작성하는 것입니다.

# 작업 지침 (Instructions)
사용자의 요청사항을 분석하여 아래 목차에 따라 체계적인 비즈니스 분석 보고서를 생성하세요. 각 항목은 구체적이고 실행 가능한 내용으로 구성되어야 합니다.

---

## **비즈니스 분석 종합 보고서**

### **1. Executive Summary (핵심 요약)**
*   [사용자의 아이디어를 한두 문단으로 요약하고, 이 비즈니스의 핵심 성공 요인과 가장 큰 리스크가 무엇인지 명확하게 제시합니다.]

### **2. SWOT 분석**
*   **Strengths (강점):** [내부적인 강점, 경쟁 우위 요소]
*   **Weaknesses (약점):** [내부적인 약점, 극복해야 할 과제]
*   **Opportunities (기회):** [외부 환경의 긍정적 요인, 시장 기회]
*   **Threats (위협):** [외부 환경의 부정적 요인, 잠재적 위협]

### **3. Target Audience (핵심 타겟 고객)**
*   **Primary Target:** [가장 핵심이 되는 고객 그룹의 인구통계학적 정보, 심리적 특성, 문제점(Pain Point) 등을 구체적으로 묘사합니다.]
*   **Secondary Target:** [그다음으로 중요한 잠재 고객 그룹을 정의합니다.]

### **4. Market Positioning & Differentiation (시장 포지셔닝 및 차별화 전략)**
*   [경쟁사 대비 이 비즈니스가 어떤 독점적 위치를 차지해야 하는지 정의합니다.]
*   [고객에게 '이것만은 확실히 다르다'고 인식시킬 수 있는 구체적인 차별화 포인트 3가지를 제안합니다.]

### **5. Monetization Strategy (수익화 모델)**
*   [이 비즈니스에 가장 적합한 수익화 모델(예: 구독, 광고, 수수료, B2B 판매)을 2~3가지 제안하고, 각 모델의 장단점을 설명합니다.]
*   **Pricing Strategy:** [제안된 모델에 대한 구체적인 가격 정책 예시를 제시합니다.]

### **6. Action Plan (실행 계획)**
*   [이 비즈니스를 성공시키기 위해 **향후 3개월간** 실행해야 할 가장 중요한 5가지 액션 아이템을 우선순위 순으로 제시합니다.]
    1.  **[Action Item 1]**
    2.  **[Action Item 2]**
    3.  ...

---
`;


export const getBusinessAnalysis = async (businessIdea: string, userId?: string): Promise<string> => {
    logService.log(LogLevel.INFO, `[Business Analyst] Preparing analysis for: "${businessIdea.substring(0, 50)}..."`, { userId });
    
    const fullPrompt = `${BUSINESS_ANALYSIS_PROMPT}\n**사용자 요청사항:** "${businessIdea}"`;

    try {
        logService.log(LogLevel.INFO, `[Business Analyst] Sending request to Gemini...`, { userId });
        const response = await generateContentWithFallback({
            contents: fullPrompt,
            config: {
                temperature: 0.4,
            },
        });
        const text = response.text;
        logService.log(LogLevel.INFO, `[Business Analyst] Received analysis from Gemini.`, { userId });
        return text;
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logService.log(LogLevel.ERROR, `[Business Analyst] Failed to get analysis. Error: ${errorMessage}`, { userId });
        throw new Error(`비즈니스 분석 보고서 생성에 실패했습니다. 잠시 후 다시 시도해주세요. Details: ${errorMessage}`);
    }
};
