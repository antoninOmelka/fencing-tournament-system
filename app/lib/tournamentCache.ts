import { Group } from "../types/group";
import { Participant } from "../types/participant";
import { Playoff } from "../types/playoff";
import { DirtyFlags, TournamentRecord } from "./tournamentRecord";

const STORAGE_KEY = "duelboard.tournament.v1";

type StoredRecord = TournamentRecord & { version: 1 };

function storage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage;
}

function isParticipant(value: unknown): value is Participant {
  if (!value || typeof value !== "object") {
    return false;
  }
  const participant = value as Participant;
  return (
    typeof participant.id === "number" &&
    typeof participant.name === "string" &&
    typeof participant.club === "string"
  );
}

function isGroup(value: unknown): value is Group {
  if (!value || typeof value !== "object") {
    return false;
  }
  const group = value as Group;
  return typeof group.id === "number" && Array.isArray(group.participants);
}

function isPlayoff(value: unknown): value is Playoff {
  if (!value || typeof value !== "object") {
    return false;
  }
  const playoff = value as Playoff;
  return Array.isArray(playoff.participants) && Array.isArray(playoff.matches);
}

function isDirtyFlags(value: unknown): value is DirtyFlags {
  if (!value || typeof value !== "object") {
    return false;
  }
  const dirty = value as DirtyFlags;
  return (
    typeof dirty.participants === "boolean" &&
    typeof dirty.groups === "boolean" &&
    typeof dirty.playoff === "boolean"
  );
}

function isStoredRecord(value: unknown): value is StoredRecord {
  if (!value || typeof value !== "object") {
    return false;
  }
  const record = value as StoredRecord;
  return (
    record.version === 1 &&
    Array.isArray(record.participants) &&
    record.participants.every(isParticipant) &&
    Array.isArray(record.groups) &&
    record.groups.every(isGroup) &&
    (record.playoff === null || isPlayoff(record.playoff)) &&
    isDirtyFlags(record.dirty)
  );
}

export function readRecord(): TournamentRecord | null {
  const store = storage();
  if (!store) {
    return null;
  }
  const raw = store.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredRecord(parsed)) {
      return null;
    }
    return {
      participants: parsed.participants,
      groups: parsed.groups,
      playoff: parsed.playoff,
      dirty: parsed.dirty,
    };
  } catch {
    return null;
  }
}

export function writeRecord(record: TournamentRecord): void {
  const store = storage();
  if (!store) {
    throw new Error("Local storage is not available");
  }
  const stored: StoredRecord = { version: 1, ...record };
  store.setItem(STORAGE_KEY, JSON.stringify(stored));
}
