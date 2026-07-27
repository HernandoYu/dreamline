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
    super('dream-recorder');
    this.version(1).stores({
      dreams: 'id, date, createdAt, updatedAt, threadId, source',
      links: 'id, fromDreamId, toDreamId, type, createdAt',
      threads: 'id, updatedAt',
      interpretSessions: 'id, dreamId, status, updatedAt',
      settings: 'id',
    });
  }
}

export const db = new DreamDatabase();
