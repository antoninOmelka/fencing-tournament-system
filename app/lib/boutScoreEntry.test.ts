import { describe, expect, it } from "vitest";
import {
  applyScorePick,
  boutCellValues,
  canEditCell,
  cellDisplay,
  cellScore,
  pairIsDraw,
} from "./boutScoreEntry";

describe("cellScore", () => {
  it("reads a plain V as 5 touches", () => {
    expect(cellScore("V")).toBe(5);
    expect(cellScore("V5")).toBe(5);
  });

  it("reads an explicit count", () => {
    expect(cellScore("V4")).toBe(4);
    expect(cellScore("D0")).toBe(0);
    expect(cellScore("D3")).toBe(3);
  });

  it("treats an empty cell and a lone D as not yet scored", () => {
    expect(cellScore("")).toBeNull();
    expect(cellScore("D")).toBeNull();
  });
});

describe("boutCellValues", () => {
  it("writes a 5-touch win as V and the loss with its count", () => {
    expect(boutCellValues(5, 3)).toEqual({ own: "V", opponent: "D3" });
    expect(boutCellValues(2, 5)).toEqual({ own: "D2", opponent: "V" });
  });

  it("keeps the count on a win short of 5", () => {
    expect(boutCellValues(4, 2)).toEqual({ own: "V4", opponent: "D2" });
    expect(boutCellValues(0, 1)).toEqual({ own: "D0", opponent: "V1" });
  });

  it("rejects a draw", () => {
    expect(boutCellValues(0, 0)).toBeNull();
    expect(boutCellValues(3, 3)).toBeNull();
    expect(boutCellValues(5, 5)).toBeNull();
  });
});

describe("applyScorePick", () => {
  const empty = [
    ["", ""],
    ["", ""],
  ];

  it("opens the opposite cell when it has no score yet", () => {
    expect(applyScorePick({ row: 0, col: 1 }, null, empty, 5)).toEqual({
      pending: { a: 0, b: 1, scores: { 0: 5 } },
      open: { row: 1, col: 0 },
      writes: [],
    });
  });

  it("treats a lone D as a missing score and opens that cell", () => {
    const results = [
      ["", "V"],
      ["D", ""],
    ];

    expect(applyScorePick({ row: 0, col: 1 }, null, results, 5)).toEqual({
      pending: { a: 0, b: 1, scores: { 0: 5 } },
      open: { row: 1, col: 0 },
      writes: [],
    });
  });

  it("finishes the bout from the second score", () => {
    const pending = { a: 0, b: 1, scores: { 0: 5 } };

    expect(applyScorePick({ row: 1, col: 0 }, pending, empty, 3)).toEqual({
      pending: null,
      open: null,
      writes: [
        { row: 1, col: 0, value: "D3" },
        { row: 0, col: 1, value: "V" },
      ],
    });
  });

  it("writes a short win with its count", () => {
    const pending = { a: 0, b: 1, scores: { 0: 4 } };

    expect(applyScorePick({ row: 1, col: 0 }, pending, empty, 2)).toEqual({
      pending: null,
      open: null,
      writes: [
        { row: 1, col: 0, value: "D2" },
        { row: 0, col: 1, value: "V4" },
      ],
    });
  });

  it("decides immediately when the opposite cell already has a score", () => {
    const results = [
      ["", "V"],
      ["D3", ""],
    ];

    expect(applyScorePick({ row: 0, col: 1 }, null, results, 4)).toEqual({
      pending: null,
      open: null,
      writes: [{ row: 0, col: 1, value: "V4" }],
    });
  });

  it("keeps a draw open and clears a saved result", () => {
    const results = [
      ["", "V"],
      ["D3", ""],
    ];

    const picked = applyScorePick({ row: 0, col: 1 }, null, results, 3);

    expect(picked.pending).toEqual({ a: 0, b: 1, scores: { 0: 3, 1: 3 } });
    expect(picked.open).toEqual({ row: 0, col: 1 });
    expect(picked.writes).toEqual([
      { row: 0, col: 1, value: "" },
      { row: 1, col: 0, value: "" },
    ]);
    expect(pairIsDraw(picked.pending)).toBe(true);
  });

  it("does not close a draw entered from scratch", () => {
    const pending = { a: 0, b: 1, scores: { 0: 4 } };

    expect(applyScorePick({ row: 1, col: 0 }, pending, empty, 4)).toEqual({
      pending: { a: 1, b: 0, scores: { 0: 4, 1: 4 } },
      open: { row: 1, col: 0 },
      writes: [],
    });
  });

  it("leaves the matrix alone when the same score is tapped again", () => {
    const results = [
      ["", "V4"],
      ["D2", ""],
    ];

    expect(applyScorePick({ row: 0, col: 1 }, null, results, 4)).toEqual({
      pending: null,
      open: null,
      writes: [],
    });
  });

  it("ignores a score outside 0–5", () => {
    expect(applyScorePick({ row: 0, col: 1 }, null, empty, 6)).toEqual({
      pending: null,
      open: { row: 0, col: 1 },
      writes: [],
    });
  });
});

describe("canEditCell", () => {
  const pending = { a: 0, b: 1, scores: { 0: 5 } };

  it("allows any off-diagonal cell when no bout is in progress", () => {
    expect(canEditCell(null, 0, 1)).toBe(true);
    expect(canEditCell(null, 2, 0)).toBe(true);
    expect(canEditCell(null, 1, 1)).toBe(false);
  });

  it("locks every cell outside the unfinished bout", () => {
    expect(canEditCell(pending, 0, 1)).toBe(true);
    expect(canEditCell(pending, 1, 0)).toBe(true);
    expect(canEditCell(pending, 0, 2)).toBe(false);
    expect(canEditCell(pending, 2, 1)).toBe(false);
  });
});

describe("cellDisplay", () => {
  it("shows the raw count until the bout is decided", () => {
    const results = [
      ["", ""],
      ["", ""],
    ];
    const pending = { a: 0, b: 1, scores: { 0: 5 } };

    expect(cellDisplay(results, pending, 0, 1)).toBe("5");
    expect(cellDisplay(results, pending, 1, 0)).toBe("");
  });

  it("shows both counts while the scores are equal", () => {
    const pending = { a: 0, b: 1, scores: { 0: 3, 1: 3 } };

    expect(
      cellDisplay(
        [
          ["", ""],
          ["", ""],
        ],
        pending,
        0,
        1,
      ),
    ).toBe("3");
    expect(
      cellDisplay(
        [
          ["", ""],
          ["", ""],
        ],
        pending,
        1,
        0,
      ),
    ).toBe("3");
  });

  it("hides a lone D while that side is still being entered", () => {
    const results = [
      ["", "V"],
      ["D", ""],
    ];
    const pending = { a: 0, b: 1, scores: { 0: 5 } };

    expect(cellDisplay(results, pending, 1, 0)).toBe("");
  });

  it("shows the saved notation when nothing is pending", () => {
    const results = [
      ["", "V"],
      ["D3", ""],
    ];

    expect(cellDisplay(results, null, 0, 1)).toBe("V");
    expect(cellDisplay(results, null, 1, 0)).toBe("D3");
  });
});
