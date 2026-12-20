export type AgentStatus =
  | 'idle'
  | 'thinking'
  | 'working'
  | 'walking'
  | 'blocked'
  | 'consulting'
  | 'done';

export type BubbleType = 'info' | 'question' | 'answer' | 'blocked' | 'success';

export interface AgentState {
  id: string;
  name: string;
  role: string;
  shortRole: string;
  color: string;
  accentColor: string;
  deskPosition: [number, number, number];
  seatRotation: number;
  expertise: string[];
  status: AgentStatus;
  position: [number, number, number];
  targetPosition: [number, number, number];
  rotation: number;
  bubble: string;
  bubbleType: BubbleType;
  talkingTo: string | null;
  currentTask: string;
}

export interface OfficeLog {
  id: string;
  timestamp: string;
  kind: 'start' | 'plan' | 'blocked' | 'consultation' | 'resolution' | 'deliverable' | 'completed';
  agentId: string;
  targetAgentId?: string;
  title: string;
  message: string;
}

export interface SocialPost {
  id: string;
  platform: 'instagram' | 'tiktok';
  format: string;
  title: string;
  caption: string;
  script?: string;
  visualPrompt?: string;
  hashtags: string[];
  scheduledTime: string;
  authorAgentId: string;
  status: 'draft' | 'published_simulated' | 'published_real' | 'error';
  mode: 'simulation' | 'real';
  mediaUrl?: string;
  metrics: {
    estimatedReach: number;
    estimatedEngagement: string;
  };
  apiResponse?: Record<string, unknown> | null;
  createdAt: string;
}

export interface SocialStatus {
  instagram: { configured: boolean; mode: 'real' | 'simulation' };
  tiktok: { configured: boolean; mode: 'real' | 'simulation' };
}

export interface TaskItem {
  id: string;
  request: string;
  status: 'running' | 'completed' | 'error';
  createdAt: string;
  report?: string;
  error?: string;
}
