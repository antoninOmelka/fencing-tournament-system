import { TournamentFile } from "../lib/tournamentFile";
import { starterParticipant, stripGroups } from "../lib/tournamentRecord";
import {
  loadTournament,
  mutateTournament,
  SyncStatus,
} from "../lib/tournamentSync";

// The local copy has to exist before a replace; a page load creates it.
async function ensureLoaded(): Promise<void> {
  await loadTournament();
}

export async function importTournamentFile(
  file: TournamentFile,
): Promise<SyncStatus> {
  await ensureLoaded();
  return mutateTournament(() => ({
    participants: file.participants,
    groups: stripGroups(file.groups),
    playoff: file.playoff,
    dirty: { participants: true, groups: true, playoff: true },
  }));
}

// Groups, their bouts and the playoff go away. The starting list stays,
// without draw lots or statistics that belonged to the cleared tournament.
export async function resetTournamentResults(): Promise<SyncStatus> {
  await ensureLoaded();
  return mutateTournament((current) => ({
    participants: current.participants.map(starterParticipant),
    groups: [],
    playoff: null,
    dirty: { participants: true, groups: true, playoff: true },
  }));
}

export async function clearTournament(): Promise<SyncStatus> {
  await ensureLoaded();
  return mutateTournament(() => ({
    participants: [],
    groups: [],
    playoff: null,
    dirty: { participants: true, groups: true, playoff: true },
  }));
}
