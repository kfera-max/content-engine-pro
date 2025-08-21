import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import type { AnalysisReportData } from '../types';
import type { LoadingState } from "../AIConsultantModule";


const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
  throw new Error("Gemini API key is missing. Please ensure VITE_GEMINI_API_KEY environment variable is set");
}

const ai = new GoogleGenerativeAI(API_KEY);

export type FileInput = { data: string; mimeType: string };
export type AnalysisInput = string | FileInput;
export type LoadingStateUpdater = (state: NonNullable<LoadingState>) => void;

const analysisSchema = {
    type: SchemaType.OBJECT,
    properties: {
        problemDefinition: {
            type: SchemaType.OBJECT,
            properties: {
                title: { type: SchemaType.STRING },
                coreProblem: { type: SchemaType.STRING },
                ultimateGoal: { type: SchemaType.STRING },
                currentChallenge: { type: SchemaType.STRING },
            },
            required: ['title', 'coreProblem', 'ultimateGoal', 'currentChallenge']
        },
        swotAnalysis: {
            type: SchemaType.OBJECT,
            properties: {
                title: { type: SchemaType.STRING },
                strength: { type: SchemaType.STRING },
                weakness: { type: SchemaType.STRING },
                opportunity: { type: SchemaType.STRING },
                threat: { type: SchemaType.STRING },
            },
            required: ['title', 'strength', 'weakness', 'opportunity', 'threat']
        },
        coreSolution: {
            type: SchemaType.OBJECT,
            properties: {
                title: { type: SchemaType.STRING },
                steps: {
                    type: SchemaType.ARRAY,
                    items: {
                        type: SchemaType.OBJECT,
                        properties: {
                            step: { type: Type.INTEGER },
                            title: { type: SchemaType.STRING },
                            description: { type: SchemaType.STRING },
                            examples: {
                                type: SchemaType.ARRAY,
                                items: { type: SchemaType.STRING }
                            }
                        },
                        required: ['step', 'title', 'description']
                    }
                }
            },
            required: ['title', 'steps']
        },
        expectedEffects: {
            type: SchemaType.OBJECT,
            properties: {
                title: { type: SchemaType.STRING },
                quantitative: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING }
                },
                qualitative: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING }
                }
            },
            required: ['title', 'quantitative', 'qualitative']
        },
        potentialRisks: {
            type: SchemaType.OBJECT,
            properties: {
                title: { type: SchemaType.STRING },
                risks: {
                    type: SchemaType.ARRAY,
                    items: {
                        type: SchemaType.OBJECT,
                        properties: {
                            risk: { type: SchemaType.STRING },
                            countermeasure: { type: SchemaType.STRING }
                        },
                        required: ['risk', 'countermeasure']
                    }
                }
            },
            required: ['title', 'risks']
        },
        additionalConsiderations: {
            type: SchemaType.OBJECT,
            properties: {
                title: { type: SchemaType.STRING },
                points: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING }
                }
            },
            required: ['title', 'points']
        }
    },
    required: ['problemDefinition', 'swotAnalysis', 'coreSolution', 'expectedEffects', 'potentialRisks', 'additionalConsiderations']
};

const basePromptInstructions = `
    [단계별 지침]
    1. [문제 정의]: 상담 내용에서 고객(피부미용 상담실장)이 직면한 핵심 문제점("상담 내용 분석을 통해 개선점 확인의 어려움"), 궁극적 목표("상담 스킬 고도화 및 매출 증대"), 그리고 당면 과제("체계적인 분석 시스템 부재")를 명확히 요약합니다.
    2. [SWOT 분석]: 고객의 현재 상황에 대한 간략한 SWOT 분석(강점: 뛰어난 상담 실력, 약점: 분석의 객관성 및 체계성 부족, 기회: 데이터 기반의 상담 품질 향상, 위협: 경쟁 심화 및 고객 기대 수준 상승)을 수행합니다.
    3. [핵심 솔루션 제안]: SWOT 분석을 바탕으로, '통화 내용 분석 및 코칭 솔루션'이라는 이름의 프로그램을 구체적으로 제안합니다. 아래 내용을 포함한 즉시 적용 가능한 액션 플랜을 제시해야 합니다.
        * 1단계 (데이터화): 모든 통화 내용을 STT(Speech-to-Text) 기술을 활용해 텍스트로 자동 변환.
        * 2단계 (자동 분석): 변환된 텍스트에서 긍정/부정 키워드, 고객 문의 패턴, 특정 시술에 대한 언급 빈도, 상담 시간 등을 AI로 자동 분석 및 요약.
        * 3단계 (개선점 도출): '놓친 부분'과 '잘한 부분'을 명확히 식별합니다. (예: 고객의 숨은 니즈 파악 실패, 특정 상품 설명 부족, 클로징 멘트의 설득력 등)
        * 4단계 (대안 스크립트 생성): '놓친 부분'에 대해 더 효과적이었을 대화 스크립트 예시를 2~3가지 생성하여 제시.
    4. [기대 효과 예측]: 제안된 솔루션이 가져올 구체적인 기대 효과를 정량적/정성적으로 예측합니다. (예: 상담 성공률 15% 증가, 신규 고객 전환율 10% 향상, 상담 시간 20% 단축을 통한 업무 효율 증대, 상담 품질 표준화 등)
    5. [잠재적 리스크 및 대응 방안]: 솔루션 실행 시 발생할 수 있는 잠재적 리스크(예: STT 변환의 부정확성, 초기 도입에 대한 심리적 저항, 데이터 프라이버시 문제)와 이에 대한 현실적인 대응 방안(예: 주요 용어 학습 기능 도입, 성공 사례 공유를 통한 도입 독려, 비식별화 조치 강화)을 제시합니다.
    6. [추가 고려사항]: 장기적인 관점에서 고객이 추가적으로 고려해야 할 사항(예: 분석 데이터를 활용한 개인화 마케팅 전략 수립, 우수 상담사례 DB 구축 및 교육 자료 활용)을 제시합니다.

    반드시 정의된 JSON 스키마를 준수하여 응답을 생성하십시오. 제목과 설명은 모두 한국어로 작성해야 합니다.
`;

export const transcribeAudio = async (
    fileInput: FileInput,
    updateState: LoadingStateUpdater
): Promise<string> => {
    updateState('transcribing');
    try {
        const audioPart = {
            inlineData: { data: fileInput.data, mimeType: fileInput.mimeType },
        };
        const transcribeResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { text: "다음 오디오 파일을 텍스트로 변환하고, 각 화자를 구분하여 '화자 1:', '화자 2:' 등으로 표시해주세요. 변환된 텍스트만 응답으로 주세요." },
                    audioPart
                ]
            },
        });
        const transcribedText = transcribeResponse.text;
        if (!transcribedText || transcribedText.trim().length === 0) {
            throw new Error("Transcription resulted in empty text.");
        }
        return transcribedText;
    } catch (error) {
        console.error("Error during transcription:", error);
        throw new Error("Failed to transcribe audio.");
    }
};

export const generateAnalysisFromText = async (
    consultationText: string,
    updateState: LoadingStateUpdater
): Promise<AnalysisReportData> => {
    updateState('analyzing');

    const analysisPrompt = `
        당신은 세계 최고의 비즈니스 전략 컨설턴트입니다. 아래 제공된 [고객 상담 내용 텍스트]를 바탕으로, 다음 [단계별 지침]에 따라 완벽한 사업 솔루션 제안을 JSON 형식으로 생성해야 합니다.

        [고객 상담 내용 텍스트]
        ${consultationText}

        ${basePromptInstructions}
    `;

    try {
        const analysisResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: analysisPrompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: analysisSchema,
            },
        });
        
        const jsonText = analysisResponse.text.trim();
        const parsedData = JSON.parse(jsonText);
        
        return parsedData as AnalysisReportData;
    } catch (error) {
        console.error("Error generating analysis:", error);
        throw new Error("Failed to get a valid response from the AI model during analysis.");
    }
};