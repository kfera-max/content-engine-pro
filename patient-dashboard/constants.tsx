import { PatientData, RecommendationType, RecommendationStatus, Sentiment, MessageSender, MessageChannel } from './types';

const mockPatientData1: PatientData = {
  patient: {
    id: 'PID-00123',
    name: 'Isabella Rossi',
    age: 34,
    preferences: {
      tone: 'Professional & Warm',
      priceSensitivity: 'Medium',
      downtimeSensitivity: 'Low',
      painSensitivity: 'High',
    },
    goals: ['Skin Rejuvenation', 'Reduce Fine Lines', 'Even Skin Tone'],
  },
  recommendations: [
    {
      id: 'REC-001',
      type: RecommendationType.REMINDER,
      title: 'Follow-up Sunscreen Application',
      description: 'Send a reminder about the importance of SPF 50+ sunscreen post-treatment.',
      confidence: 95,
      status: RecommendationStatus.PENDING,
    },
    {
      id: 'REC-002',
      type: RecommendationType.PROCEDURE,
      title: 'Next Microneedling Session',
      description: 'Suggest booking the next session in 4-6 weeks to maintain results.',
      confidence: 88,
      status: RecommendationStatus.PENDING,
    },
    {
      id: 'REC-003',
      type: RecommendationType.EDUCATION,
      title: 'Hydration Guide',
      description: 'Share a guide on hydrating serums containing hyaluronic acid.',
      confidence: 92,
      status: RecommendationStatus.SENT,
    },
  ],
  conversationQuality: {
    overallScore: 88,
    sentiment: Sentiment.POSITIVE,
    firstContactResolution: 92,
    policyRisks: 5,
    coachingNote: "Excellent empathy shown. Could be slightly more concise in the next interaction.",
  },
  procedureHistory: [
    {
      id: 'PROC-01',
      name: 'Microneedling',
      date: '2024-06-15',
      area: 'Full Face',
    },
    {
      id: 'PROC-02',
      name: 'Chemical Peel',
      date: '2024-03-10',
      area: 'Cheeks & Forehead',
    },
  ],
  conversationHistory: [
    { id: 'MSG-01', text: 'Hi, I had the microneedling session yesterday and my face is quite red. Is this normal?', timestamp: '10:30 AM', sender: MessageSender.PATIENT, channel: MessageChannel.KAKAO },
    { id: 'MSG-02', text: 'Hello Isabella. Yes, some redness is expected for 24-48 hours post-treatment. We recommend applying the calming serum we provided.', timestamp: '10:32 AM', sender: MessageSender.STAFF, channel: MessageChannel.INTERNAL },
    { id: 'MSG-03', text: 'Okay, thank you. I will do that.', timestamp: '10:35 AM', sender: MessageSender.PATIENT, channel: MessageChannel.KAKAO },
  ],
};

const mockPatientData2: PatientData = {
  patient: {
    id: 'PID-00456',
    name: 'John Davis',
    age: 45,
    preferences: {
      tone: 'Direct & Efficient',
      priceSensitivity: 'Low',
      downtimeSensitivity: 'High',
      painSensitivity: 'Medium',
    },
    goals: ['Reduce Wrinkles', 'Acne Scarring'],
  },
  recommendations: [
    {
      id: 'REC-004',
      type: RecommendationType.PROCEDURE,
      title: 'Botox Consultation',
      description: 'Suggest a consultation for botox treatment on forehead lines.',
      confidence: 91,
      status: RecommendationStatus.PENDING,
    },
    {
      id: 'REC-005',
      type: RecommendationType.EDUCATION,
      title: 'Retinol Usage Guide',
      description: 'Educate on the benefits and proper usage of retinol for anti-aging.',
      confidence: 85,
      status: RecommendationStatus.PENDING,
    },
  ],
  conversationQuality: {
    overallScore: 75,
    sentiment: Sentiment.NEUTRAL,
    firstContactResolution: 80,
    policyRisks: 10,
    coachingNote: "Patient prefers quick, to-the-point answers. Avoid overly conversational tone.",
  },
  procedureHistory: [
    {
      id: 'PROC-04',
      name: 'Laser Resurfacing',
      date: '2024-05-20',
      area: 'Full Face',
    },
  ],
  conversationHistory: [
     { id: 'MSG-04', text: 'When can I expect to see results from the laser treatment?', timestamp: '02:15 PM', sender: MessageSender.PATIENT, channel: MessageChannel.NAVER },
     { id: 'MSG-05', text: 'Hi John, full results from laser resurfacing are typically visible after 3-6 months as collagen rebuilds. You should see initial improvements in texture within a few weeks.', timestamp: '02:18 PM', sender: MessageSender.STAFF, channel: MessageChannel.INTERNAL },
  ],
};

const mockPatientData3: PatientData = {
  patient: {
    id: 'PID-00789',
    name: 'Emily White',
    age: 28,
    preferences: {
      tone: 'Friendly & Reassuring',
      priceSensitivity: 'High',
      downtimeSensitivity: 'Medium',
      painSensitivity: 'Low',
    },
    goals: ['Hydration', 'Glowy Skin', 'Preventative Care'],
  },
  recommendations: [
    {
      id: 'REC-006',
      type: RecommendationType.REMINDER,
      title: 'Monthly HydraFacial',
      description: 'Remind patient to book her next monthly HydraFacial session.',
      confidence: 98,
      status: RecommendationStatus.SENT,
    },
  ],
  conversationQuality: {
    overallScore: 95,
    sentiment: Sentiment.POSITIVE,
    firstContactResolution: 100,
    policyRisks: 0,
    coachingNote: "Patient responds well to friendly check-ins and positive reinforcement.",
  },
  procedureHistory: [
    {
      id: 'PROC-05',
      name: 'HydraFacial',
      date: '2024-06-01',
      area: 'Full Face',
    },
    {
      id: 'PROC-06',
      name: 'HydraFacial',
      date: '2024-05-02',
      area: 'Full Face',
    },
  ],
  conversationHistory: [
     { id: 'MSG-06', text: 'My skin feels amazing after the last facial! ✨', timestamp: '09:00 AM', sender: MessageSender.PATIENT, channel: MessageChannel.INSTAGRAM },
     { id: 'MSG-07', text: 'We are so glad to hear that, Emily! Keep glowing!', timestamp: '09:05 AM', sender: MessageSender.STAFF, channel: MessageChannel.INTERNAL },
  ],
};

export const mockPatients: PatientData[] = [mockPatientData1, mockPatientData2, mockPatientData3];

export const BellIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </svg>
);

export const SyringeIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.275 3.033L20.967 13.725a1.916 1.916 0 010 2.708l-2.121 2.121a1.916 1.916 0 01-2.708 0L5.414 7.832m4.861-4.799l-2.122 2.121m2.122-2.121L12.4 5.154m-2.125-2.121L3 10.325v3.536L6.536 17.4h3.535l7.293-7.293" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21l3.536-3.536" />
    </svg>
);

export const BookIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

export const KakaoIcon = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 32 32" fill="#3c1e1e">
        <path d="M16 4.64c-6.96 0-12.64 4.48-12.64 10.08 0 3.52 2.32 6.64 5.76 8.48l-1.84 6.72 7.2-3.68c.48.08 1.04.08 1.52.08 6.96 0 12.64-4.48 12.64-10.08s-5.68-10.08-12.64-10.08z"/>
    </svg>
);

export const NaverIcon = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="#03C75A">
        <path d="M16.273 11.245h-3.818v-3.818h3.818v3.818zm-5.091 0h-3.818v-3.818h3.818v3.818zm5.091 5.091h-3.818v-3.818h3.818v3.818zm-5.091 0h-3.818v-3.818h3.818v3.818zM21 3H3c-.55 0-1 .45-1 1v16c0 .55.45 1 1 1h18c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1zM8.455 18.273H3.364V5.636h5.091v12.637zm10.182 0h-5.091V5.636h5.091v12.637z"/>
    </svg>
);

export const InstagramIcon = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
    </svg>
);

// Sidebar Icons
export const ChatIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

export const UsersIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M15 21a6 6 0 00-9-5.197m0 0A5.995 5.995 0 0112 13a5.995 5.995 0 01-3 5.197" />
  </svg>
);

export const DocumentTextIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

export const CogIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

export const SearchIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
  </svg>
);