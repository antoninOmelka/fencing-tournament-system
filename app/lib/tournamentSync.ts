import { Group } from "../types/group";
import { Participant } from "../types/participant";
import { Playoff } from "../types/playoff";
import { apiRequest, isOfflineError } from "../services/apiRequest";
import { readRecord, writeRecord } from "./tournamentCache";
import { setSyncOffline, setSyncPending } from "./syncStatus";
import {
  DirtyFlags,
  TournamentRecord,
  cleanDirty,
  isDirty,
  reconcileDirty,
  stripGroups,
} from "./tournamentRecord";

export type SyncStatus = "synced" | "saved-locally";

const JSON_HEADERS = { "Content-Type": "application/json" };

let chain: Promise<SyncStatus> = Promise.resolve("synced");
let retryTimer: number | null = null;
let loading: Promise<TournamentRecord> | null = null;

function browserIsOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

function cancelRetry(): void {
  if (retryTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function scheduleRetry(): void {
  if (typeof window === "undefined" || retryTimer !== null) {
    return;
  }
  retryTimer = window.setTimeout(() => {
    retryTimer = null;
    void flushTournament();
  }, 5000);
}

async function fetchRemoteRecord(): Promise<Omit<TournamentRecord, "dirty">> {
  const [participants, groups, playoff] = await Promise.all([
    apiRequest<Participant[]>("/api/participants"),
    apiRequest<Group[]>("/api/groups"),
    apiRequest<Playoff | null>("/api/playoff"),
  ]);
  return {
    participants,
    groups: stripGroups(groups),
    playoff,
  };
}

async function pushRecord(sent: TournamentRecord): Promise<DirtyFlags> {
  const pushed: DirtyFlags = {
    participants: false,
    groups: false,
    playoff: false,
  };
  if (sent.dirty.participants) {
    await apiRequest<unknown>("/api/participants", {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify(sent.participants),
    });
    pushed.participants = true;
  }
  if (sent.dirty.groups) {
    await apiRequest<unknown>("/api/groups", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify(stripGroups(sent.groups)),
    });
    pushed.groups = true;
  }
  if (sent.dirty.playoff) {
    if (sent.playoff === null) {
      await apiRequest<unknown>("/api/playoff", { method: "DELETE" });
    } else {
      await apiRequest<unknown>("/api/playoff", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(sent.playoff),
      });
    }
    pushed.playoff = true;
  }
  return pushed;
}

// Pushes whatever is dirty, then repeats if a newer edit arrived mid-request.
// Network failure keeps the local copy and reports it as saved on the device.
async function pushUntilSettled(): Promise<SyncStatus> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const sent = readRecord();
    if (!sent || !isDirty(sent.dirty)) {
      cancelRetry();
      setSyncPending(false);
      setSyncOffline(browserIsOffline());
      return "synced";
    }

    setSyncPending(true);
    let pushed: DirtyFlags = {
      participants: false,
      groups: false,
      playoff: false,
    };
    try {
      pushed = await pushRecord(sent);
      const latest = readRecord() ?? sent;
      const dirty = reconcileDirty(sent, latest, pushed);
      writeRecord({ ...latest, dirty });
      if (!isDirty(dirty)) {
        cancelRetry();
        setSyncPending(false);
        setSyncOffline(browserIsOffline());
        return "synced";
      }
    } catch (error) {
      const latest = readRecord() ?? sent;
      const dirty = reconcileDirty(sent, latest, pushed);
      writeRecord({ ...latest, dirty });
      setSyncPending(isDirty(dirty));
      if (isOfflineError(error)) {
        setSyncOffline(true);
        scheduleRetry();
        return "saved-locally";
      }
      throw error;
    }
  }

  setSyncPending(true);
  scheduleRetry();
  return "saved-locally";
}

export function enqueuePush(): Promise<SyncStatus> {
  const run = chain.then(() => pushUntilSettled());
  chain = run.then(
    (status) => status,
    () => "saved-locally" as SyncStatus,
  );
  return run;
}

export async function flushTournament(): Promise<void> {
  const current = readRecord();
  if (!current || !isDirty(current.dirty)) {
    setSyncPending(false);
    return;
  }
  try {
    await enqueuePush();
  } catch {
    // The server rejected the push. The banner stays until a later visit retries.
  }
}

async function loadTournamentOnce(): Promise<TournamentRecord> {
  const local = readRecord();
  if (local && isDirty(local.dirty)) {
    await enqueuePush().catch(() => undefined);
    const latest = readRecord();
    if (latest) {
      return latest;
    }
  }

  try {
    const remote = await fetchRemoteRecord();
    const current = readRecord();
    // An edit made while the download was in flight is the newer copy.
    if (current && isDirty(current.dirty)) {
      return current;
    }
    const clean: TournamentRecord = { ...remote, dirty: cleanDirty() };
    writeRecord(clean);
    setSyncPending(false);
    setSyncOffline(false);
    return clean;
  } catch (error) {
    const fallback = readRecord();
    if (fallback) {
      if (isOfflineError(error)) {
        setSyncOffline(true);
      }
      setSyncPending(isDirty(fallback.dirty));
      return fallback;
    }
    throw error;
  }
}

export function loadTournament(): Promise<TournamentRecord> {
  if (!loading) {
    loading = loadTournamentOnce().finally(() => {
      loading = null;
    });
  }
  return loading;
}

export async function mutateTournament(
  update: (current: TournamentRecord) => TournamentRecord,
): Promise<SyncStatus> {
  const current = readRecord();
  if (!current) {
    throw new Error("Tournament data is not loaded");
  }
  const next = update(current);
  writeRecord(next);
  setSyncPending(isDirty(next.dirty));
  return enqueuePush();
}

export function startConnectivitySync(): () => void {
  const onOnline = () => {
    setSyncOffline(false);
    void flushTournament();
  };
  const onOffline = () => {
    setSyncOffline(true);
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") {
      void flushTournament();
    }
  };

  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  document.addEventListener("visibilitychange", onVisible);
  setSyncOffline(browserIsOffline());

  const record = readRecord();
  setSyncPending(!!record && isDirty(record.dirty));
  if (record && isDirty(record.dirty)) {
    void flushTournament();
  }

  return () => {
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
