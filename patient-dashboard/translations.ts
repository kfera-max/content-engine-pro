import { Language } from './types';

type TranslationStrings = {
  [key: string]: string;
};

export const translations: Record<Language, TranslationStrings> = {
  en: {
    // App & Layout
    pageTitle: 'Customer Chat',
    selectPatientPlaceholder: 'Select a patient from the list to view their details.',
    // SidebarNav
    nav_chat: 'Customer Chat',
    nav_customers: 'Customers',
    nav_templates: 'Templates',
    nav_settings: 'Settings',
    // PatientList
    patientListTitle: 'Customer Chat',
    searchByName: 'Search by name...',
    // PatientProfile
    patientProfileTitle: 'Patient Profile',
    patientIdLabel: 'ID',
    ageLabel: 'Age',
    toneLabel: 'Preferred Tone',
    priceSensitivityLabel: 'Price Sensitivity',
    painSensitivityLabel: 'Pain Sensitivity',
    goalsLabel: 'Goals',
    // ConversationQuality (Removed from UI, but keys kept for potential future use)
    conversationQualityTitle: 'Latest Conversation Quality',
    overallScoreLabel: 'Overall Score',
    sentimentLabel: 'Sentiment',
    fcrLabel: 'FCR',
    policyRisksLabel: 'Policy Risks',
    coachingNoteLabel: 'Coaching Note',
    // AIRecommendations
    aiRecommendationsTitle: 'AI Recommendations',
    // RecommendationCard
    sendButton: 'Send',
    sentButton: 'Sent',
    // ProcedureHistory
    procedureHistoryTitle: 'Procedure History',
    // ConversationHistory
    conversationHistoryTitle: 'Conversation History',
    typeMessagePlaceholder: 'Type your message...',
    sendMessageButton: 'Send',
  },
  ko: {
    // App & Layout
    pageTitle: '고객채팅',
    selectPatientPlaceholder: '목록에서 환자를 선택하여 상세 정보를 확인하세요.',
    // SidebarNav
    nav_chat: '고객채팅',
    nav_customers: '고객 관리',
    nav_templates: '콘텐츠',
    nav_settings: '설정',
    // PatientList
    patientListTitle: '고객채팅',
    searchByName: '고객명으로 검색...',
    // PatientProfile
    patientProfileTitle: '환자 프로필',
    patientIdLabel: 'ID',
    ageLabel: '나이',
    toneLabel: '선호 톤',
    priceSensitivityLabel: '가격 민감도',
    painSensitivityLabel: '통증 민감도',
    goalsLabel: '목표',
    // ConversationQuality (Removed from UI, but keys kept for potential future use)
    conversationQualityTitle: '최신 대화 품질',
    overallScoreLabel: '전체 점수',
    sentimentLabel: '감성',
    fcrLabel: 'FCR',
    policyRisksLabel: '정책 위험',
    coachingNoteLabel: '코칭 노트',
    // AIRecommendations
    aiRecommendationsTitle: 'AI 추천',
    // RecommendationCard
    sendButton: '보내기',
    sentButton: '전송됨',
    // ProcedureHistory
    procedureHistoryTitle: '시술 내역',
    // ConversationHistory
    conversationHistoryTitle: '대화 내역',
    typeMessagePlaceholder: '메시지를 입력하세요...',
    sendMessageButton: '전송',
  },
};