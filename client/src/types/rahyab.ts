export interface ProcessingPhase {
  name: string;
  status: "pending" | "active" | "completed" | "failed";
  startTime?: string;
  endTime?: string;
  data?: any;
}

export interface QueryOptions {
  searchLevel: "fast" | "medium" | "deep";
  adversarialMode: boolean;
  deepSearch: boolean;
}

export interface LiveSource {
  url: string;
  title: string;
  summary: string;
  timestamp: string;
}

export interface ProcessingStatus {
  phases: ProcessingPhase[];
  sources: LiveSource[];
  timestamp: string;
}

export interface RAHYABQuery {
  id: string;
  content: string;
  status: string;
  searchLevel: string;
  adversarialMode: boolean;
  deepSearch: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface RAHYABResult {
  executiveSummary: string;
  engineeredSolution: {
    title: string;
    steps: string[];
  };
  evidenceDossier: {
    title: string;
    sources: Array<{
      url: string;
      title: string;
      summary: string;
      relevanceScore: number;
      isVerified: boolean;
    }>;
  };
  redTeamAnalysis: {
    title: string;
    potentialFailures: string[];
    mitigationStrategies: string[];
  };
  visualData: {
    nodes: Array<{
      id: string;
      label: string;
      type: string;
      details: string;
      centrality: number;
    }>;
    edges: Array<{
      from: string;
      to: string;
      label: string;
    }>;
  };
}

export interface QueryData {
  query: RAHYABQuery;
  result?: RAHYABResult;
  sources: Array<{
    url: string;
    title: string;
    summary: string;
    relevanceScore: number;
    isVerified: boolean;
  }>;
  processingPhases: ProcessingPhase[];
}

// Authentication Types
export interface User {
  id: string;
  username: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: User;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  tokens?: AuthTokens;
  error?: string;
}

export interface LoginForm {
  username: string;
  password: string;
}

export interface RegisterForm {
  username: string;
  password: string;
  confirmPassword: string;
}
