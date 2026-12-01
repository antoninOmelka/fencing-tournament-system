import { Participant } from "../types/participant";
import { presentGroups } from "../lib/presentGroups";
import { sortParticipantsByResults } from "../lib/sortParticipantsByResults";
import { loadTournament } from "../lib/tournamentSync";

export async function getResults(): Promise<Participant[]> {
  const record = await loadTournament();
  return sortParticipantsByResults(
    presentGroups(record.groups, record.participants),
  );
}
