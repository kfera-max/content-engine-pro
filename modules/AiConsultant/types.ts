
export interface ProblemDefinition {
    title: string;
    coreProblem: string;
    ultimateGoal: string;
    currentChallenge: string;
}

export interface SwotAnalysis {
    title: string;
    strength: string;
    weakness: string;
    opportunity: string;
    threat: string;
}

export interface ActionPlanStep {
    step: number;
    title: string;
    description: string;
    examples?: string[];
}

export interface CoreSolution {
    title: string;
    steps: ActionPlanStep[];
}

export interface ExpectedEffects {
    title: string;
    quantitative: string[];
    qualitative: string[];
}

export interface Risk {
    risk: string;
    countermeasure: string;
}

export interface PotentialRisks {
    title: string;
    risks: Risk[];
}

export interface AdditionalConsiderations {
    title: string;
    points: string[];
}

export interface AnalysisReportData {
    problemDefinition: ProblemDefinition;
    swotAnalysis: SwotAnalysis;
    coreSolution: CoreSolution;
    expectedEffects: ExpectedEffects;
    potentialRisks: PotentialRisks;
    additionalConsiderations: AdditionalConsiderations;
}

export interface HistoryItem {
    id: string;
    timestamp: string;
    summary: string;
    analysisData: AnalysisReportData;
    transcribedText: string | null;
}
