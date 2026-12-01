import { Group } from "../types/group";
import { Participant } from "../types/participant";
import { Playoff } from "../types/playoff";

export type DirtyFlags = {
  participants: boolean;
  groups: boolean;
  playoff: boolean;
};

// One tournament, as kept in the browser. Dirty flags mean this device has
// edits the server has not confirmed yet — that copy wins until the push lands.
export type TournamentRecord = {
  participants: Participant[];
  groups: Group[];
  playoff: Playoff | null;
  dirty: DirtyFlags;
};

export function cleanDirty(): DirtyFlags {
  return { participants: false, groups: false, playoff: false };
}

export function emptyRecord(): TournamentRecord {
  return {
    participants: [],
    groups: [],
    playoff: null,
    dirty: cleanDirty(),
  };
}

export function isDirty(dirty: DirtyFlags): boolean {
  return dirty.participants || dirty.groups || dirty.playoff;
}

// The results matrix is an edit buffer. Match records are the stored form,
// matching what the server writes to disk.
export function stripGroup(group: Group): Group {
  return {
    id: group.id,
    participants: group.participants,
    matches: group.matches,
  };
}

export function stripGroups(groups: Group[]): Group[] {
  return groups.map(stripGroup);
}

export function sameJson(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

// A key stays dirty when this push did not send it, or a newer edit landed
// while the request was in flight. A confirmed unchanged key is clean.
export function reconcileDirty(
  sent: TournamentRecord,
  latest: TournamentRecord,
  pushed: DirtyFlags,
): DirtyFlags {
  return {
    participants:
      pushed.participants && sameJson(latest.participants, sent.participants)
        ? false
        : latest.dirty.participants,
    groups:
      pushed.groups &&
      sameJson(stripGroups(latest.groups), stripGroups(sent.groups))
        ? false
        : latest.dirty.groups,
    playoff:
      pushed.playoff && sameJson(latest.playoff, sent.playoff)
        ? false
        : latest.dirty.playoff,
  };
}

// The people who start: identity and seeding rank, without draw lots or
// bout statistics that belong to a generated tournament.
export function starterParticipant(participant: Participant): Participant {
  return {
    id: participant.id,
    name: participant.name,
    year: participant.year,
    club: participant.club,
    ranking: participant.ranking,
  };
}

export function upsertParticipant(
  participants: Participant[],
  participant: Participant,
): Participant[] {
  const index = participants.findIndex((item) => item.id === participant.id);
  if (index === -1) {
    return [...participants, participant];
  }
  const next = participants.slice();
  next[index] = { ...participants[index], ...participant };
  return next;
}

export function removeParticipant(
  participants: Participant[],
  participantId: number,
): Participant[] {
  if (!participants.some((participant) => participant.id === participantId)) {
    throw new Error("Participant not found");
  }
  return participants.filter((participant) => participant.id !== participantId);
}

export function replaceGroup(groups: Group[], group: Group): Group[] {
  const stored = stripGroup(group);
  let found = false;
  const next = groups.map((current) => {
    if (current.id !== stored.id) {
      return current;
    }
    found = true;
    return stored;
  });
  if (!found) {
    throw new Error("Group not found");
  }
  return next;
}
