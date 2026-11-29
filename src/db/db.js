import Dexie from 'dexie';

// Local (offline) database. Every synced table follows the same record shape:
// id, farmId, createdAt, updatedAt, deletedAt (soft delete), version, syncStatus.
export const db = new Dexie('krishi360');

db.version(1).stores({
  farms: 'id, updatedAt, deletedAt',
  // Pending changes to push to the server. opId makes pushes idempotent.
  outbox: 'opId, status, createdAt, farmId',
  // Who changed what, with before/after snapshots.
  auditLogs: 'id, farmId, entity, entityId, createdAt',
});
// Later phases add tables with db.version(2).stores({...}) etc.
