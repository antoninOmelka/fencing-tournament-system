import { Playoff, PlayoffMatch } from "../types/playoff";

function boutIsScored(match: PlayoffMatch): boolean {
  const bothFencers = match.firstId !== null && match.secondId !== null;
  if (!bothFencers) {
    const bye =
      (match.firstId !== null && match.secondId === null) ||
      (match.firstId === null && match.secondId !== null);
    return bye && match.winnerId !== null;
  }
  return (
    match.firstScore !== undefined &&
    match.secondScore !== undefined &&
    match.firstScore !== match.secondScore &&
    match.winnerId !== null
  );
}

// Every bout has a result, including the final, so the tournament has a winner.
// A bye counts without a score. Equal scores do not.
export function isPlayoffComplete(playoff: Playoff): boolean {
  if (playoff.matches.length === 0) {
    return false;
  }
  const totalRounds = playoff.matches.reduce(
    (max, match) => Math.max(max, match.round),
    0,
  );
  const final = playoff.matches.find((match) => match.round === totalRounds);
  if (!final || final.winnerId === null) {
    return false;
  }
  return playoff.matches.every(boutIsScored);
}

export function formatPlayoffPlace(place: number): string {
  return place === 3 ? "3T" : String(place);
}
