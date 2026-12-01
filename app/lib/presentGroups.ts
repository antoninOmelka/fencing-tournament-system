import { calculateStats } from "./calculateStats";
import { resultsFromMatches } from "./resultsFromMatches";
import { syncParticipants } from "./syncParticipants";
import { Group } from "../types/group";
import { Participant } from "../types/participant";
import { Playoff } from "../types/playoff";

// Groups and the playoff store copies of participants. Identity fields are
// refreshed from the master list, then stats and the results matrix are
// derived from match records. Nothing derived is part of the stored copy.
export function presentGroups(groups: Group[], master: Participant[]): Group[] {
  return groups.map((group) => {
    const synced = {
      ...group,
      participants: syncParticipants(group.participants, master),
    };
    return {
      ...synced,
      participants: calculateStats(synced),
      results: resultsFromMatches(synced.participants, group.matches || []),
    };
  });
}

export function presentPlayoff(
  playoff: Playoff | null,
  master: Participant[],
): Playoff | null {
  if (!playoff) {
    return null;
  }
  return {
    ...playoff,
    participants: syncParticipants(playoff.participants, master),
  };
}
