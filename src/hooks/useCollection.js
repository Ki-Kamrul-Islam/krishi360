import { useLiveQuery } from 'dexie-react-hooks';

/** Live list of a farm's non-deleted records. Returns undefined while loading. */
export function useCollection(repo, farmId) {
  return useLiveQuery(() => repo.list(farmId), [farmId]);
}
