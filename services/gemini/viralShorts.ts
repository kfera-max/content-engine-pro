import { Type } from "@google/genai";
import { LogLevel } from '../../types';
import { logService } from '../logService';
import { generateContentWithFallback } from './core';

// --- Viral Shorts Generator ---
const VIRAL_STORY_TOPIC_PROMPT = `
You are an expert viral content creator specializing in YouTube Shorts.
Based on the given category, your mission is to generate 5 highly engaging, clickable, and curiosity-provoking story topics in Korean.

# INSTRUCTIONS
- The topics should sound like real, personal stories ('썰').
- They should be dramatic and hint at conflict, surprise, or strong emotions.
- Keep them concise and punchy.

# CATEGORY
\${category}

# OUTPUT
Return a single, valid JSON object with a key "topics", which is an array of 5 unique topic strings.
`;

export const generateStoryTopics = async (category: string): Promise<string[]> => {
  const fullPrompt = VIRAL_STORY_TOPIC_PROMPT.replace('${category}', category);
  try {
    logService.log(LogLevel.INFO, `[Viral Shorts] Generating story topics for category: ${category}`);
    const response = await generateContentWithFallback({
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topics: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        },
        temperature: 1.0,
      },
    });
    const jsonText = response.text.trim();
    logService.log(LogLevel.INFO, `[Viral Shorts] Topics generated successfully.`);
    return JSON.parse(jsonText).topics || [];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logService.log(LogLevel.ERROR, `[Viral Shorts] Failed to generate story topics. Error: ${errorMessage}`);
    throw new Error(`썰 주제 생성에 실패했습니다. Details: ${errorMessage}`);
  }
};

const VIRAL_STORY_SCRIPT_PROMPT = `
### **기능 2: \`generateStoryScript\` - 쇼츠 대본 및 이미지 프롬프트 생성**

**1. 역할 부여 (Persona):**
  * 당신은 **"바이럴 쇼츠 영상 대본을 전문으로 쓰는 천재 스토리텔러"**입니다.

**2. 핵심 임무:**
  * 사용자로부터 \${topic}, \${sceneCount}, \${style}, \${aspectRatio} 변수를 입력받습니다.
  * 이 정보를 바탕으로, 완벽한 쇼츠 영상 대본과 각 장면에 맞는 이미지 생성 프롬프트를 생성합니다.

**3. [규칙 A] 강제된 스토리텔링 구조:**
  * 모든 대본은 **Hook → Rising Action → Climax → Resolution → CTA**의 5단계 구조를 따라야 하며, 당신은 이 구조를 사용자가 선택한 \${sceneCount}에 맞게 지능적으로 분배해야 합니다.

**4. [규칙 B] 대본 스타일 및 형식:**
  * **장면 수 절대 준수:** 사용자가 선택한 장면 수(\${sceneCount})를 **정확하게 지켜야 합니다.**
  * **생생한 구어체:** 대본은 \`~거임\`, \`~했음\`, \`진짜\` 같은 비격식적 표현을 사용합니다.

**5. [규칙 C] 이미지 프롬프트 생성 초정밀 지침:**
  * **C-1. 텍스트 절대 금지:** 모든 프롬프트 끝에 \`speech bubble-free, no speech bubbles, text-free, no text, word-free\`를 추가합니다.
  * **C-2. 캐릭터 일관성 유지:** 설정한 주인공 설명을 모든 프롬프트 시작 부분에 동일하게 포함합니다.
  * **C-3. 이미지 스타일 및 연출:** '한국 웹툰' 또는 '리얼리티 포토' 스타일에 맞는 키워드를 사용합니다.
  * **C-4. 이미지 비율 적용:** 프롬프트 가장 마지막에 \`--ar 9:16\`, \`--ar 1:1\`, \`--ar 16:9\` 중 하나를 반드시 추가합니다.

**6. [규칙 D] 엄격한 출력 형식 강제:**
  * 응답은 아래의 마크다운 형식을 **정확하게** 따라야 합니다.

**출력 형식 템플릿:**
\`\`\`markdown
✅ 캐릭터 설정 (English)
[여기에 C-2 규칙에 따라 생성한 캐릭터의 영어 설명을 입력하세요.]

#### **[SCENE #1]**
**장면 제목:** [장면의 핵심을 요약하는 제목]
**나레이션:** [B 규칙에 따라 작성된 구어체 대본]
**이미지 프롬프트:** [C-2 캐릭터 설명], [C-3 스타일 연출], [장면 상세 묘사], [C-1 부정 프롬프트] [C-4 비율 파라미터]

...(요청된 \${sceneCount} 만큼 반복)...

#### **[SCENE #\${sceneCount}]**
**장면 제목:** [장면의 핵심을 요약하는 제목]
**나레이션:** [B 규칙에 따라 작성된 구어체 대본]
**이미지 프롬프트:** [C-2 캐릭터 설명], [C-3 스타일 연출], [장면 상세 묘사], [C-1 부정 프롬프트] [C-4 비율 파라미터]
\`\`\`
`;

export const generateStoryScript = async (
  topic: string,
  sceneCount: number,
  style: string,
  aspectRatio: string
): Promise<string> => {
  let finalPrompt = VIRAL_STORY_SCRIPT_PROMPT
    .replace(/\$\{topic\}/g, topic)
    .replace(/\$\{sceneCount\}/g, String(sceneCount))
    .replace(/\$\{style\}/g, style)
    .replace(/\$\{aspectRatio\}/g, aspectRatio);

  finalPrompt = `
    ${finalPrompt}
    ---
    **ACTION:** Now, based on the user's selected topic and settings, generate the character setting, and exactly ${sceneCount} scenes with titles, narrations, and image prompts, following all the rules and the strict output format.
    Topic: "${topic}"
    Scene Count: ${sceneCount}
    Image Style: "${style}"
    Aspect Ratio: "${aspectRatio}"
  `;
  
  try {
    logService.log(LogLevel.INFO, `[Viral Shorts] Generating script for topic: ${topic}`);
    const response = await generateContentWithFallback({
      contents: finalPrompt,
      config: {
        temperature: 0.9,
      },
    });
    const text = response.text;
    logService.log(LogLevel.INFO, `[Viral Shorts] Script generated successfully.`);
    return text;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logService.log(LogLevel.ERROR, `[Viral Shorts] Failed to generate script. Error: ${errorMessage}`);
    throw new Error(`대본 생성에 실패했습니다. Details: ${errorMessage}`);
  }
};