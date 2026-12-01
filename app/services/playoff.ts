import { Playoff } from "../types/playoff";
import { presentPlayoff } from "../lib/presentGroups";
import {
  loadTournament,
  mutateTournament,
  SyncStatus,
} from "../lib/tournamentSync";

export async function getPlayoff(): Promise<Playoff | null> {
  const record = await loadTournament();
  return presentPlayoff(record.playoff, record.participants);
}

export async function postPlayoff(playoff: Playoff): Promise<SyncStatus> {
  return mutateTournament((current) => ({
    ...current,
    playoff,
    dirty: { ...current.dirty, playoff: true },
  }));
}

export async function deletePlayoff(): Promise<SyncStatus> {
  return mutateTournament((current) => ({
    ...current,
    playoff: null,
    dirty: { ...current.dirty, playoff: true },
  }));
}
