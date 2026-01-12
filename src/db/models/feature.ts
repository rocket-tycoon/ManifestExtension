export type FeatureState = 'proposed' | 'specified' | 'implemented' | 'deprecated';

export interface FeatureContent {
  description: string;
  technicalNotes: string;
  keyFiles: string[];
}

export interface Feature {
  id: string;
  moduleId: string;
  title: string;
  state: FeatureState;
  content: FeatureContent;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
}
