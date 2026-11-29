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
// Phase 02: land, plots, crop cycles and their activity timeline.
// (Tables not listed here keep their v1 definition.)
db.version(2).stores({
  lands: 'id, farmId, updatedAt, deletedAt',
  plots: 'id, farmId, landId, deletedAt',
  cropCycles: 'id, farmId, landId, plotId, status, season, deletedAt',
  activities: 'id, farmId, cropCycleId, landId, date, status, deletedAt',
});
// Phase 03: materials (seeds / fertilizers / pesticides) with a stock ledger,
// soil tests and crop monitoring. stockTx is the single source of truth for stock levels.
db.version(3).stores({
  materials: 'id, farmId, kind, deletedAt',
  stockTx: 'id, farmId, materialId, refId, date, deletedAt',
  soilTests: 'id, farmId, landId, date, deletedAt',
  monitorings: 'id, farmId, cropCycleId, date, deletedAt',
});
// Later phases add tables with db.version(4).stores({...}) etc.
