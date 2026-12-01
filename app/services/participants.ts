import { Participant } from "../types/participant";
import {
  loadTournament,
  mutateTournament,
  SyncStatus,
} from "../lib/tournamentSync";
import { removeParticipant, upsertParticipant } from "../lib/tournamentRecord";

export async function getParticipants(): Promise<Participant[]> {
  const record = await loadTournament();
  return record.participants;
}

export async function updateParticipant(
  participant: Participant,
): Promise<SyncStatus> {
  return mutateTournament((current) => ({
    ...current,
    participants: upsertParticipant(current.participants, participant),
    dirty: { ...current.dirty, participants: true },
  }));
}

export async function deleteParticipant(
  participantId: string,
): Promise<SyncStatus> {
  const id = Number(participantId);
  return mutateTournament((current) => ({
    ...current,
    participants: removeParticipant(current.participants, id),
    dirty: { ...current.dirty, participants: true },
  }));
}
