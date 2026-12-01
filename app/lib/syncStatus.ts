export type SyncSnapshot = {
  offline: boolean;
  pending: boolean;
};

const serverSnapshot: SyncSnapshot = { offline: false, pending: false };

let snapshot: SyncSnapshot = serverSnapshot;
const listeners = new Set<() => void>();

function commit(next: SyncSnapshot): void {
  if (next.offline === snapshot.offline && next.pending === snapshot.pending) {
    return;
  }
  snapshot = next;
  listeners.forEach((listener) => listener());
}

export function subscribeSyncStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSyncStatus(): SyncSnapshot {
  return snapshot;
}

export function getServerSyncStatus(): SyncSnapshot {
  return serverSnapshot;
}

export function setSyncOffline(offline: boolean): void {
  commit({ ...snapshot, offline });
}

export function setSyncPending(pending: boolean): void {
  commit({ ...snapshot, pending });
}
