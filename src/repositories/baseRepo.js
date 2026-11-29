import { db } from '../db/db';
import { newId, nowISO } from '../utils/id';

// Generic repository. UI never touches Dexie directly; later a REST-backed
// repository can replace this with the same method names.
// Every write also records an audit log + an outbox entry in ONE transaction,
// so history and sync queue can never disagree with the data.

async function record(op, entity, entityId, before, after, ctx, rec) {
  const createdAt = nowISO();
  const farmId = ctx?.farmId ?? rec.farmId ?? rec.id;
  await db.auditLogs.add({
    id: newId(),
    farmId,
    entity,
    entityId,
    action: op,
    before,
    after,
    userId: ctx?.userId ?? 'local-user',
    createdAt,
  });
  await db.outbox.add({
    opId: newId(),
    farmId,
    entity,
    entityId,
    op,
    payload: after ?? { id: entityId },
    baseVersion: before?.version ?? 0,
    status: 'pending',
    createdAt,
  });
}

export function createRepo(entity) {
  const table = () => db.table(entity);
  const tx = (fn) => db.transaction('rw', db.table(entity), db.outbox, db.auditLogs, fn);

  return {
    get: (id) => table().get(id),

    async list(farmId) {
      const rows = await table().toArray();
      return rows.filter((r) => !r.deletedAt && (!farmId || r.farmId === farmId));
    },

    create(data, ctx) {
      const now = nowISO();
      const rec = {
        ...data,
        id: data.id || newId(),
        version: 1,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'pending',
      };
      return tx(async () => {
        await table().add(rec);
        await record('create', entity, rec.id, null, rec, ctx, rec);
        return rec;
      });
    },

    update(id, changes, ctx) {
      return tx(async () => {
        const before = await table().get(id);
        if (!before) throw new Error(`${entity} ${id} not found`);
        const after = {
          ...before,
          ...changes,
          id: before.id,
          version: before.version + 1,
          updatedAt: nowISO(),
          syncStatus: 'pending',
        };
        await table().put(after);
        await record('update', entity, id, before, after, ctx, after);
        return after;
      });
    },

    // Soft delete: the row stays (for audit, recovery and sync).
    softDelete(id, ctx) {
      return tx(async () => {
        const before = await table().get(id);
        if (!before) throw new Error(`${entity} ${id} not found`);
        const now = nowISO();
        const after = { ...before, deletedAt: now, updatedAt: now, version: before.version + 1, syncStatus: 'pending' };
        await table().put(after);
        await record('delete', entity, id, before, after, ctx, after);
        return after;
      });
    },
  };
}
