export * from './feature';
export * from './criterion';
export * from './session';
export * from './task';

export interface Module {
  id: string;
  name: string;
  projectId: string;
  createdAt: string;
}

export interface FeatureVersion {
  featureId: string;
  version: number;
  snapshot: string; // JSON serialized feature state
  message: string;
  author: 'user' | 'agent' | 'system';
  createdAt: string;
}

export interface ImplementationNote {
  id: string;
  featureId: string;
  taskId: string;
  content: string;
  filesChanged: string[];
  createdAt: string;
}
