import { describe, expect, it } from "vitest";
import { TournamentRecord, emptyRecord } from "./tournamentRecord";
import { buildTournamentFile, parseTournamentFile } from "./tournamentFile";

const novak = {
  id: 1,
  name: "Novak",
  year: 2000,
  club: "Sokol",
  ranking: 1,
};

function finishedRecord(): TournamentRecord {
  return {
    ...emptyRecord(),
    participants: [novak],
    groups: [
      {
        id: 1,
        participants: [{ ...novak, drawNumber: 2 }],
        matches: [
          {
            firstId: 1,
            secondId: 2,
            winnerId: 1,
            firstScore: 5,
            secondScore: 2,
          },
        ],
        results: [["", "V5"]],
      },
    ],
    playoff: {
      participants: [novak],
      matches: [
        {
          id: 1,
          round: 1,
          slot: 0,
          firstId: 1,
          secondId: 2,
          winnerId: 1,
        },
      ],
    },
  };
}

describe("tournament file", () => {
  it("exports participants, group bouts and the playoff without the results matrix", () => {
    const file = buildTournamentFile(finishedRecord());

    expect(file.version).toBe(1);
    expect(file.participants).toEqual([novak]);
    expect(file.groups[0].matches).toEqual([
      { firstId: 1, secondId: 2, winnerId: 1, firstScore: 5, secondScore: 2 },
    ]);
    expect(file.groups[0].results).toBeUndefined();
    expect(file.playoff?.matches[0].winnerId).toBe(1);
  });

  it("reads an export back into the same tournament", () => {
    const file = buildTournamentFile(finishedRecord());

    expect(parseTournamentFile(JSON.stringify(file))).toEqual(file);
  });

  it("drops a results matrix that arrived in an imported file", () => {
    const file = buildTournamentFile(finishedRecord());
    const withMatrix = {
      ...file,
      groups: file.groups.map((group) => ({
        ...group,
        results: [["", "V5"]],
      })),
    };

    const imported = parseTournamentFile(JSON.stringify(withMatrix));
    expect(imported.groups[0].results).toBeUndefined();
  });

  it("rejects a file that is not this export", () => {
    expect(() => parseTournamentFile("not json")).toThrow(
      "The file is not valid JSON",
    );
    expect(() =>
      parseTournamentFile(JSON.stringify({ participants: [] })),
    ).toThrow("This file is not a tournament export");
  });
});
