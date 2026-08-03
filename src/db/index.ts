import Dexie, { type EntityTable } from 'dexie';
import type {
  AppSettings,
  Dream,
  DreamLink,
  InterpretSession,
  Thread,
} from '../types';

export class DreamDatabase extends Dexie {
  dreams!: EntityTable<Dream, 'id'>;
  links!: EntityTable<DreamLink, 'id'>;
  threads!: EntityTable<Thread, 'id'>;
  interpretSessions!: EntityTable<InterpretSession, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor() {
    super('dreamline');
    this.version(1).stores({
      dreams: 'id, date, createdAt, updatedAt, threadId, source',
      links: 'id, fromDreamId, toDreamId, type, createdAt',
      threads: 'id, updatedAt',
      interpretSessions: 'id, dreamId, status, updatedAt',
      settings: 'id',
    });

    // v2：InterpretSession 增 questions / userSummary / aiSummary 等（无新索引）
    this.version(2)
      .stores({
        dreams: 'id, date, createdAt, updatedAt, threadId, source',
        links: 'id, fromDreamId, toDreamId, type, createdAt',
        threads: 'id, updatedAt',
        interpretSessions: 'id, dreamId, status, updatedAt',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        await tx
          .table('interpretSessions')
          .toCollection()
          .modify((s: InterpretSession) => {
            if (s.userSummary == null && s.summary) {
              s.userSummary = s.summary;
            }
            if (s.questions == null) {
              s.questionSource = s.questionSource ?? 'default';
            }
          });
      });
  }
}

export const db = new DreamDatabase();