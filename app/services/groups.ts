import { Group } from "../types/group";
import { presentGroups } from "../lib/presentGroups";
import {
  loadTournament,
  mutateTournament,
  SyncStatus,
} from "../lib/tournamentSync";
import { replaceGroup, stripGroups } from "../lib/tournamentRecord";

export async function getGroups(): Promise<Group[]> {
  const record = await loadTournament();
  return presentGroups(record.groups, record.participants);
}

export async function getGroup(id: number): Promise<Group | null> {
  const groups = await getGroups();
  return groups.find((group) => group.id === id) ?? null;
}

export async function saveGeneratedGroups(
  groups: Group[],
): Promise<SyncStatus> {
  return mutateTournament((current) => ({
    ...current,
    groups: stripGroups(groups),
    playoff: null,
    dirty: { ...current.dirty, groups: true, playoff: true },
  }));
}

export async function updateGroup(
  groupId: number,
  groupData: Group,
): Promise<SyncStatus> {
  return mutateTournament((current) => ({
    ...current,
    groups: replaceGroup(current.groups, { ...groupData, id: groupId }),
    dirty: { ...current.dirty, groups: true },
  }));
}
