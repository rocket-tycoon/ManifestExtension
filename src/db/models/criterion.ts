export type CriterionStatus = 'pending' | 'complete' | 'blocked';
export type VerificationType = 'manual' | 'test';

export interface AcceptanceCriterion {
  id: string;
  featureId: string;
  text: string;
  status: CriterionStatus;
  completedByTaskId?: string;
  verification: VerificationType;
  testFile?: string;
  sortOrder: number;
}
