export type SessionStatus = 'active' | 'completed' | 'failed';

export interface Session {
  id: string;
  featureId: string;
  goal: string;
  status: SessionStatus;
  featureVersionBefore: number;
  featureVersionAfter?: number;
  createdAt: string;
  completedAt?: string;
}
