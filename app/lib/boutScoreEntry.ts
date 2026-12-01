import { parseResultValue } from "./parseResultValue";

export type BoutCell = {
  row: number;
  col: number;
};

// One side's touches while a bout is still open. `a` and `b` are the two
// fencer indexes; `scores` is keyed by the fencer who scored them.
export type PendingBout = {
  a: number;
  b: number;
  scores: { [index: number]: number };
};

export type ScorePick = {
  pending: PendingBout | null;
  open: BoutCell | null;
  writes: Array<{ row: number; col: number; value: string }>;
};

// Touches already stored in a cell. "V" is a 5-touch victory. A lone "D"
// or an empty cell has no score yet, so the bout still needs that side.
export function cellScore(value: string): number | null {
  const parsed = parseResultValue(value);
  if (!parsed || parsed.score === null) {
    return null;
  }
  return parsed.score;
}

function formatSide(score: number, won: boolean): string {
  if (won) {
    // a win to 5 is written as a plain "V"; a shorter win keeps the count
    return score === 5 ? "V" : `V${score}`;
  }
  return `D${score}`;
}

// Both cells once the two touch counts are known. null when they are equal —
// a draw is not a result, so the bout stays editable.
export function boutCellValues(
  score: number,
  opponentScore: number,
): { own: string; opponent: string } | null {
  if (score === opponentScore) {
    return null;
  }
  return {
    own: formatSide(score, score > opponentScore),
    opponent: formatSide(opponentScore, opponentScore > score),
  };
}

export function sameBout(cell: BoutCell, bout: PendingBout): boolean {
  return (
    (cell.row === bout.a && cell.col === bout.b) ||
    (cell.row === bout.b && cell.col === bout.a)
  );
}

export function pairIsDraw(pending: PendingBout | null): boolean {
  if (!pending) {
    return false;
  }
  const left = pending.scores[pending.a];
  const right = pending.scores[pending.b];
  return left !== undefined && right !== undefined && left === right;
}

// An open, unfinished bout owns both of its cells. Every other cell waits.
export function canEditCell(
  pending: PendingBout | null,
  row: number,
  col: number,
): boolean {
  if (row === col) {
    return false;
  }
  if (!pending) {
    return true;
  }
  return sameBout({ row, col }, pending);
}

export function cellDisplay(
  results: string[][],
  pending: PendingBout | null,
  row: number,
  col: number,
): string {
  if (!pending || !sameBout({ row, col }, pending)) {
    return results[row]?.[col] ?? "";
  }
  const own = pending.scores[row];
  if (own === undefined) {
    // This side is still open. A lone "D" is only a placeholder, so the
    // cell stays blank until a touch count is chosen.
    const saved = results[row]?.[col] ?? "";
    return cellScore(saved) === null ? "" : saved;
  }
  const other = pending.scores[col];
  if (other === undefined || own === other) {
    return String(own);
  }
  return boutCellValues(own, other)?.own ?? String(own);
}

export function enteredScore(
  results: string[][],
  pending: PendingBout | null,
  row: number,
  col: number,
): number | null {
  if (pending && sameBout({ row, col }, pending)) {
    const score = pending.scores[row];
    if (score !== undefined) {
      return score;
    }
  }
  return cellScore(results[row]?.[col] ?? "");
}

function isTouchCount(score: number): boolean {
  return Number.isInteger(score) && score >= 0 && score <= 5;
}

// Applies one tap on the 0–5 pad for the open cell.
// A missing opposite score moves the pad to that cell. A draw keeps both
// cells open and wipes a previously saved result. A decided bout writes
// V/D and closes.
export function applyScorePick(
  open: BoutCell,
  pending: PendingBout | null,
  results: string[][],
  score: number,
): ScorePick {
  if (!isTouchCount(score)) {
    return { pending, open, writes: [] };
  }

  const { row, col } = open;
  const scores: { [index: number]: number } = {};
  if (pending && sameBout(open, pending)) {
    Object.assign(scores, pending.scores);
  }
  scores[row] = score;
  if (scores[col] === undefined) {
    const mirrored = cellScore(results[col]?.[row] ?? "");
    if (mirrored !== null) {
      scores[col] = mirrored;
    }
  }

  const other = scores[col];
  if (other === undefined) {
    return {
      pending: { a: row, b: col, scores },
      open: { row: col, col: row },
      writes: [],
    };
  }

  const formatted = boutCellValues(score, other);
  if (!formatted) {
    const writes: ScorePick["writes"] = [];
    if ((results[row]?.[col] ?? "") !== "") {
      writes.push({ row, col, value: "" });
    }
    if ((results[col]?.[row] ?? "") !== "") {
      writes.push({ row: col, col: row, value: "" });
    }
    return {
      pending: { a: row, b: col, scores },
      open: { row, col },
      writes,
    };
  }

  const writes: ScorePick["writes"] = [];
  if ((results[row]?.[col] ?? "") !== formatted.own) {
    writes.push({ row, col, value: formatted.own });
  }
  if ((results[col]?.[row] ?? "") !== formatted.opponent) {
    writes.push({ row: col, col: row, value: formatted.opponent });
  }
  return { pending: null, open: null, writes };
}
