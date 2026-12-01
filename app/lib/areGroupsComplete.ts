import { Group } from "../types/group";
import { cellScore } from "./boutScoreEntry";

function isGroupTableComplete(group: Group): boolean {
  const size = group.participants.length;
  const results = group.results;
  if (size < 2 || !results || results.length !== size) {
    return false;
  }

  for (let row = 0; row < size; row++) {
    const line = results[row];
    if (!line || line.length !== size) {
      return false;
    }
    for (let col = row + 1; col < size; col++) {
      const own = cellScore(line[col] ?? "");
      const theirs = cellScore(results[col]?.[row] ?? "");
      if (own === null || theirs === null || own === theirs) {
        return false;
      }
    }
  }
  return true;
}

// Every group matrix has a finished result in every bout. A blank cell, a
// lone "D", or a draw leaves the table unfinished.
export function areGroupsComplete(groups: Group[]): boolean {
  return groups.length > 0 && groups.every(isGroupTableComplete);
}
