// Client-side unique IDs. Generated on the device so records can be created offline
// and later synced without ID clashes.
export function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export const nowISO = () => new Date().toISOString();
