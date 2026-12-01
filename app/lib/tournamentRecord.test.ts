import { describe, expect, it } from "vitest";
import { Participant } from "../types/participant";
import { presentGroups } from "./presentGroups";
import {
  TournamentRecord,
  cleanDirty,
  emptyRecord,
  isDirty,
  reconcileDirty,
  removeParticipant,
  replaceGroup,
  starterParticipant,
  stripGroups,
  upsertParticipant,
} from "./tournamentRecord";

const novak: Participant = {
  id: 1,
  name: "Novak",
  year: 2000,
  club: "Sokol",
  ranking: 1,
};

function record(overrides: Partial<TournamentRecord> = {}): TournamentRecord {
  return { ...emptyRecord(), ...overrides };
}

describe("tournament record edits", () => {
  it("appends a new participant and merges an existing one", () => {
    const added = upsertParticipant([], novak);
    const renamed = upsertParticipant(added, { ...novak, name: "Novakova" });

    expect(renamed).toEqual([{ ...novak, name: "Novakova" }]);
  });

  it("keeps only the starting fields of a participant", () => {
    expect(
      starterParticipant({
        ...novak,
        drawNumber: 4,
        groupRanking: 1,
        wins: 3,
        winsRate: 1,
        pointsScored: 15,
        pointsReceived: 4,
        index: 11,
      }),
    ).toEqual(novak);
  });

  it("removes a participant and refuses an unknown id", () => {
    expect(removeParticipant([novak], 1)).toEqual([]);
    expect(() => removeParticipant([novak], 2)).toThrow(
      "Participant not found",
    );
  });

  it("replaces one group and drops the results matrix", () => {
    const groups = replaceGroup(
      [
        {
          id: 1,
          participants: [novak],
          matches: [],
          results: [["", "V"]],
        },
      ],
      {
        id: 1,
        participants: [novak],
        matches: [{ firstId: 1, secondId: 2, winnerId: 1 }],
        results: [["", "V"]],
      },
    );

    expect(groups[0].results).toBeUndefined();
    expect(groups[0].matches).toEqual([
      { firstId: 1, secondId: 2, winnerId: 1 },
    ]);
    expect(stripGroups(groups)[0].results).toBeUndefined();
  });
});

describe("reconcileDirty", () => {
  it("clears only the keys this push confirmed", () => {
    const sent = record({
      participants: [novak],
      dirty: { participants: true, groups: true, playoff: true },
    });
    const latest = record({
      participants: [novak],
      dirty: { participants: true, groups: true, playoff: true },
    });

    expect(
      reconcileDirty(sent, latest, {
        participants: true,
        groups: false,
        playoff: false,
      }),
    ).toEqual({ participants: false, groups: true, playoff: true });
  });

  it("keeps a key dirty when a newer edit arrived during the push", () => {
    const sent = record({ participants: [novak] });
    const latest = record({
      participants: [{ ...novak, club: "Dukla" }],
      dirty: { participants: true, groups: false, playoff: false },
    });

    expect(
      reconcileDirty(sent, latest, {
        participants: true,
        groups: false,
        playoff: false,
      }).participants,
    ).toBe(true);
  });
});

describe("presentGroups", () => {
  it("derives a victory from the stored match record", () => {
    const opponent: Participant = {
      id: 2,
      name: "Horak",
      year: 2001,
      club: "Dukla",
      ranking: 2,
    };
    const [group] = presentGroups(
      [
        {
          id: 1,
          participants: [novak, opponent],
          matches: [
            {
              firstId: 1,
              secondId: 2,
              winnerId: 1,
              firstScore: 5,
              secondScore: 3,
            },
          ],
        },
      ],
      [novak, opponent],
    );

    expect(group.participants[0].wins).toBe(1);
    expect(group.results?.[0][1]).toBe("V");
    expect(group.results?.[1][0]).toBe("D3");
  });
});

describe("isDirty", () => {
  it("is false for a clean record", () => {
    expect(isDirty(cleanDirty())).toBe(false);
    expect(isDirty({ ...cleanDirty(), groups: true })).toBe(true);
  });
});
