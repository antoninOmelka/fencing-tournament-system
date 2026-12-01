import { describe, expect, it } from "vitest";
import { Group } from "../types/group";
import { areGroupsComplete } from "./areGroupsComplete";

function groupWith(results: string[][]): Group {
  return {
    id: 1,
    participants: results.map((_, index) => ({
      id: index + 1,
      name: `P${index + 1}`,
      year: 2000,
      club: "Club",
      ranking: index + 1,
    })),
    results,
  };
}

describe("areGroupsComplete", () => {
  it("is false until every bout in every group has two unequal scores", () => {
    expect(areGroupsComplete([])).toBe(false);
    expect(
      areGroupsComplete([
        groupWith([
          ["", "D2"],
          ["V", ""],
        ]),
      ]),
    ).toBe(true);
    expect(
      areGroupsComplete([
        groupWith([
          ["", ""],
          ["", ""],
        ]),
      ]),
    ).toBe(false);
    expect(
      areGroupsComplete([
        groupWith([
          ["", "D"],
          ["V", ""],
        ]),
      ]),
    ).toBe(false);
    expect(
      areGroupsComplete([
        groupWith([
          ["", "V4", "D2"],
          ["D3", "", ""],
          ["V", "", ""],
        ]),
      ]),
    ).toBe(false);
  });

  it("requires every group, not just the first", () => {
    const done = groupWith([
      ["", "D2"],
      ["V", ""],
    ]);
    const open = groupWith([
      ["", ""],
      ["", ""],
    ]);

    expect(areGroupsComplete([done, { ...open, id: 2 }])).toBe(false);
  });
});
