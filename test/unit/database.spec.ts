import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { RocketCrewDatabase } from '../../src/db/database';
import type { Feature } from '../../src/db/models';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

describe('RocketCrewDatabase', () => {
  let db: RocketCrewDatabase;
  let dbPath: string;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `rocketcrew-test-${Date.now()}.db`);
    db = new RocketCrewDatabase(dbPath);
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  describe('Feature operations', () => {
    const sampleFeature: Feature = {
      id: 'feat-001',
      moduleId: 'mod-001',
      title: 'User Login',
      state: 'proposed',
      content: {
        description: 'Users can log in with email and password',
        technicalNotes: '',
        keyFiles: [],
      },
      currentVersion: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    describe('createFeature', () => {
      it('stores a feature in the database', () => {
        db.createFeature(sampleFeature);

        const retrieved = db.getFeature(sampleFeature.id);
        expect(retrieved).toBeDefined();
        expect(retrieved?.title).toBe('User Login');
      });

      it('stores nested content as JSON', () => {
        db.createFeature(sampleFeature);

        const retrieved = db.getFeature(sampleFeature.id);
        expect(retrieved?.content.description).toBe('Users can log in with email and password');
      });
    });

    describe('getFeature', () => {
      it('returns undefined for non-existent feature', () => {
        const result = db.getFeature('non-existent');
        expect(result).toBeUndefined();
      });
    });

    describe('getAllFeatures', () => {
      it('returns empty array when no features exist', () => {
        const features = db.getAllFeatures();
        expect(features).toEqual([]);
      });

      it('returns all created features', () => {
        db.createFeature(sampleFeature);
        db.createFeature({
          ...sampleFeature,
          id: 'feat-002',
          title: 'User Logout',
        });

        const features = db.getAllFeatures();
        expect(features).toHaveLength(2);
      });
    });

    describe('updateFeature', () => {
      it('updates feature state', () => {
        db.createFeature(sampleFeature);

        db.updateFeature({
          ...sampleFeature,
          state: 'implemented',
          updatedAt: new Date().toISOString(),
        });

        const retrieved = db.getFeature(sampleFeature.id);
        expect(retrieved?.state).toBe('implemented');
      });
    });
  });

  describe('AcceptanceCriteria operations', () => {
    describe('getCriteriaByFeature', () => {
      it('returns empty array when no criteria exist', () => {
        const criteria = db.getCriteriaByFeature('non-existent');
        expect(criteria).toEqual([]);
      });
    });
  });

  describe('Session operations', () => {
    describe('getSession', () => {
      it('returns undefined for non-existent session', () => {
        const result = db.getSession('non-existent');
        expect(result).toBeUndefined();
      });
    });
  });

  describe('Task operations', () => {
    describe('getTask', () => {
      it('returns undefined for non-existent task', () => {
        const result = db.getTask('non-existent');
        expect(result).toBeUndefined();
      });
    });

    describe('getTasksBySession', () => {
      it('returns empty array when no tasks exist', () => {
        const tasks = db.getTasksBySession('non-existent');
        expect(tasks).toEqual([]);
      });
    });
  });
});
