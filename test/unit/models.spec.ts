import { describe, it, expect } from 'vitest';
import type { Feature, FeatureState, AcceptanceCriterion, Session, Task } from '../../src/db/models';

describe('Data Models', () => {
  describe('Feature', () => {
    it('supports all valid states', () => {
      const states: FeatureState[] = ['proposed', 'specified', 'implemented', 'deprecated'];

      states.forEach(state => {
        const feature: Feature = {
          id: 'test',
          moduleId: 'mod',
          title: 'Test Feature',
          state,
          content: { description: '', technicalNotes: '', keyFiles: [] },
          currentVersion: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        expect(feature.state).toBe(state);
      });
    });

    it('content includes required fields', () => {
      const feature: Feature = {
        id: 'test',
        moduleId: 'mod',
        title: 'Test',
        state: 'proposed',
        content: {
          description: 'A description',
          technicalNotes: 'Some notes',
          keyFiles: ['src/file.ts'],
        },
        currentVersion: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      expect(feature.content.description).toBeDefined();
      expect(feature.content.technicalNotes).toBeDefined();
      expect(feature.content.keyFiles).toBeInstanceOf(Array);
    });
  });

  describe('AcceptanceCriterion', () => {
    it('supports all valid statuses', () => {
      const statuses = ['pending', 'complete', 'blocked'] as const;

      statuses.forEach(status => {
        const criterion: AcceptanceCriterion = {
          id: 'crit-1',
          featureId: 'feat-1',
          text: 'Test criterion',
          status,
          verification: 'manual',
          sortOrder: 0,
        };

        expect(criterion.status).toBe(status);
      });
    });

    it('supports manual and test verification types', () => {
      const types = ['manual', 'test'] as const;

      types.forEach(verification => {
        const criterion: AcceptanceCriterion = {
          id: 'crit-1',
          featureId: 'feat-1',
          text: 'Test criterion',
          status: 'pending',
          verification,
          sortOrder: 0,
        };

        expect(criterion.verification).toBe(verification);
      });
    });
  });

  describe('Session', () => {
    it('tracks feature version before and after', () => {
      const session: Session = {
        id: 'sess-1',
        featureId: 'feat-1',
        goal: 'Initial implementation',
        status: 'completed',
        featureVersionBefore: 1,
        featureVersionAfter: 2,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
      };

      expect(session.featureVersionBefore).toBe(1);
      expect(session.featureVersionAfter).toBe(2);
    });
  });

  describe('Task', () => {
    it('supports all agent types', () => {
      const agentTypes = ['claude', 'gemini', 'codex'] as const;

      agentTypes.forEach(agentType => {
        const task: Task = {
          id: 'task-1',
          sessionId: 'sess-1',
          title: 'Test task',
          scope: 'frontend',
          status: 'pending',
          agentType,
          createdAt: new Date().toISOString(),
        };

        expect(task.agentType).toBe(agentType);
      });
    });
  });
});
