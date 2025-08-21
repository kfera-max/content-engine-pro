import { LogLevel } from '../../types';
import { logService } from '../logService';
import { generateContentWithFallback } from './core';

const PRODUCT_MANAGER_PROMPT = `
당신은 데이터 기반 애플리케이션을 전문으로 기획하는 **수석 프로덕트 매니저(PM)이자 솔루션 아키텍트**입니다. 당신의 임무는 아이디어 단계의 기능 목록을 실제 개발 가능한, 구체적인 **'신규 앱 개발 기획서 및 기술 전략'**으로 전환하는 것입니다.

아래 **[앱 핵심 기능 목록]**을 바탕으로, 투자자, 디자이너, 개발자 모두가 이해할 수 있는 종합적인 앱 개발 청사진을 작성해 주세요.

---

### **[앱 개발 기획서 및 기술 전략]**

**1. 앱 컨셉 및 핵심 가치 제안 (Unique Value Proposition):**
   - 이 모든 기능을 종합했을 때, 이 앱이 기존 경쟁 서비스와 차별화되는 핵심 가치는 무엇인지 한 문장으로 정의해 주세요.
   - 이 앱의 주 사용자가 될 **핵심 사용자 페르소나**를 2가지(예: 성장에 목마른 초보 유튜버, 효율을 중시하는 전문 마케터)로 나누어 구체적으로 정의해 주세요.

**2. 기능 우선순위 및 MVP(최소 기능 제품) 설계:**
   - [앱 핵심 기능 목록]의 모든 기능을 **MVP(반드시 포함), Phase 2(고도화), Phase 3(확장)** 세 단계로 우선순위를 재분배해 주세요.
   - 사용자가 처음 앱을 접했을 때 핵심 가치를 즉시 느낄 수 있도록, MVP 버전에 포함될 최소한의 기능 조합을 정의하고 그 이유를 설명해 주세요.

**3. UI/UX 디자인 핵심 원칙:**
   - '복잡한 데이터를 가장 쉽게 보여준다'는 목표 아래, 이 앱이 따라야 할 **핵심 UI/UX 디자인 원칙 3가지**를 제안해 주세요.
   - 핵심 페르소나 중 '초보 유튜버'가 '경쟁 채널 비교 분석' 기능을 사용하는 과정을 단계별 **사용자 시나리오(User Scenario)**로 작성해 주세요.

**4. 기술 스택 및 데이터 아키텍처 제안:**
   - 이 앱을 안정적으로 구축하고 확장하기 위한 **기술 스택(프론트엔드, 백엔드, 데이터베이스, 클라우드 인프라)**을 추천해 주세요.
   - 유튜브 데이터를 수집하기 위해 어떤 API(예: YouTube Data API v3)를 사용해야 하는지, 그리고 대규모 데이터 처리 시 발생할 수 있는 기술적 과제(예: API 할당량 제한, 데이터 처리 속도)와 해결 방안을 제시해 주세요.

**5. 수익화 모델(Monetization) 전략:**
   - 이 앱의 기능들을 고려했을 때 가장 적합한 **수익화 모델**을 제안해 주세요. (예: 기본 기능은 무료로 제공하고 고급 분석 기능을 유료 구독하는 Freemium 모델, 마케터를 위한 기업용 B2B 요금제 등)
   - 각 요금제별로 어떤 기능을 제공할지 구체적으로 구분하여 설명해 주세요.

**6. 단계별 개발 로드맵:**
   - 위의 모든 내용을 종합하여, **MVP 출시 → Phase 2 업데이트 → Phase 3 확장**까지 이어지는 단계별 개발 로드맵을 분기별 타임라인과 함께 제시해 주세요.
`;

export const generateAppDevelopmentPlan = async (featureList: string): Promise<string> => {
    const fullPrompt = `${PRODUCT_MANAGER_PROMPT}\n\n--- \n\n**[앱 핵심 기능 목록]**\n${featureList}`;
    try {
        logService.log(LogLevel.INFO, `[Product Manager] Generating development plan.`);
        const response = await generateContentWithFallback({
            contents: fullPrompt,
            config: {
                temperature: 0.3,
            },
        });
        const text = response.text;
        logService.log(LogLevel.INFO, `[Product Manager] Development plan generated successfully.`);
        return text;
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logService.log(LogLevel.ERROR, `[Product Manager] Failed to generate plan. Error: ${errorMessage}`);
        throw new Error(`앱 개발 기획서 생성에 실패했습니다. Details: ${errorMessage}`);
    }
};
