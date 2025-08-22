
export enum RecommendationType {
  REMINDER = 'reminder',
  PROCEDURE = 'procedure',
  EDUCATION = 'education',
}

export enum RecommendationStatus {
  PENDING = 'pending',
  SENT = 'sent',
}

export enum Sentiment {
  POSITIVE = 'Positive',
  NEUTRAL = 'Neutral',
  NEGATIVE = 'Negative',
}

export type Language = 'en' | 'ko';

export enum MessageSender {
  PATIENT = 'patient',
  STAFF = 'staff',
  BOT = 'bot',
}

export enum MessageChannel {
  KAKAO = 'kakao',
  NAVER = 'naver',
  INSTAGRAM = 'instagram',
  INTERNAL = 'internal',
}

export interface Message {
  id: string;
  text: string;
  timestamp: string;
  sender: MessageSender;
  channel: MessageChannel;
}


export interface Patient {
  id: string;
  name: string;
  age: number;
  preferences: {
    tone: string;
    priceSensitivity: string;
    downtimeSensitivity: string;
    painSensitivity: string;
  };
  goals: string[];
}

export interface Recommendation {
  id:string;
  type: RecommendationType;
  title: string;
  description: string;
  confidence: number;
  status: RecommendationStatus;
}

export interface ConversationQuality {
  overallScore: number;
  sentiment: Sentiment;
  firstContactResolution: number;
  policyRisks: number;
  coachingNote: string;
}

export interface Procedure {
  id: string;
  name: string;
  date: string;
  area: string;
}

export interface PatientData {
  patient: Patient;
  recommendations: Recommendation[];
  conversationQuality: ConversationQuality;
  procedureHistory: Procedure[];
  conversationHistory: Message[];
}
