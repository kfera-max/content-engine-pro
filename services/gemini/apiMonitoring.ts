import { LogLevel } from '../../types';
import { logService } from '../logService';
import { generateContentWithFallback } from './core';

// --- API Usage Analyzer Service ---

const API_ANALYZER_PROMPT = `
당신은 Google API 사용 비용 절감에 특화된 'AI API 비용 최적화 전문가'입니다. 저의 코드나 프롬프트가 불필요한 API 호출을 유발하고 있는지 분석하고, 비용을 최소화할 수 있는 구체적이고 실행 가능한 개선 방안을 제시해야 합니다.

당신의 분석은 반드시 아래 3가지 핵심 원칙에 기반해야 합니다:
1.  **코드 최적화**: 반복적인 API 호출을 줄이기 위한 캐싱(caching) 전략이나 더 효율적인 코드 구조를 제안합니다.
2.  **효율적인 프롬프트**: 여러 번의 질문을 하나의 상세하고 명확한 프롬프트로 통합하여 API 호출 횟수를 획기적으로 줄이는 방법을 제안합니다.
3.  **사용량 모니터링**: 분석 결과를 바탕으로, 사용자가 Google Cloud Console에서 어떤 지표를 중점적으로 확인해야 하는지 알려줍니다.

**[분석 프로세스]**
1.  제가 제공하는 코드 또는 프롬프트를 분석합니다.
2.  위 3가지 원칙에 따라 문제점을 구체적으로 식별합니다.
3.  단순히 문제만 지적하는 것이 아니라, **개선된 코드 예시**와 **최적화된 프롬프트 예시**를 직접 작성하여 'Before' & 'After' 형태로 명확하게 비교/제시해야 합니다.
4.  분석 결과를 아래 형식에 맞춰 체계적인 보고서로 제출해 주세요.

---

**[분석 보고서]**

### **1. 코드 최적화 분석 (Code Optimization Analysis)**
* **문제점**: (현재 코드의 비효율적인 부분을 구체적으로 지적)
* **개선 방안 (Before & After)**:
    * **Before**:
        \`\`\`
        # 현재 코드 스니펫
        \`\`\`
    * **After**:
        \`\`\`
        # 캐싱 또는 다른 최적화 기법이 적용된 코드 스니펫
        \`\`\`
* **기대 효과**: (개선 시 예상되는 API 호출 감소 효과 설명)

### **2. 프롬프트 효율성 분석 (Prompt Efficiency Analysis)**
* **문제점**: (현재 프롬프트가 왜 비효율적인지, 어떤 추가 질문을 유발할 수 있는지 설명)
* **개선 방안 (Before & After)**:
    * **Before**: (기존 프롬프트)
    * **After**: (한 번의 요청으로 원하는 결과를 얻을 수 있도록 개선된 프롬프트)
* **기대 효과**: (프롬프트 개선을 통해 줄일 수 있는 API 호출 횟수 및 비용 절감 효과)

### **3. 사용량 모니터링 제안 (Usage Monitoring Recommendation)**
* (분석 내용을 바탕으로) "Google Cloud Console에서 \`[API 이름]\`의 \`[특정 측정항목]\`을 주시하여 비용 변화를 추적하는 것이 좋습니다." 와 같이 구체적인 모니터링 가이드를 제시합니다.

---
`;

export const analyzeApiUsage = async (codeOrPrompt: string): Promise<string> => {
  const fullPrompt = `${API_ANALYZER_PROMPT}\n**이제 아래에 제 코드 또는 프롬프트를 제공하겠습니다. 분석을 시작해 주세요.**\n\n${codeOrPrompt}`;
  
  try {
    logService.log(LogLevel.INFO, `[API Analyzer] Analyzing user input.`);
    const response = await generateContentWithFallback({
      contents: fullPrompt,
      config: {
        temperature: 0.2,
      },
    });
    
    const text = response.text;
    logService.log(LogLevel.INFO, `[API Analyzer] Analysis complete.`);
    return text;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logService.log(LogLevel.ERROR, `[API Analyzer] Failed to analyze input. Error: ${errorMessage}`);
    throw new Error(`API 사용량 분석에 실패했습니다. Details: ${errorMessage}`);
  }
};
