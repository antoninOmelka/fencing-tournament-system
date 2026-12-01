import { Playoff, PlayoffMatch } from "../types/playoff";
import { propagatePlayoffWinners } from "./generatePlayoff";

function isTouchCount(score: number): boolean {
  return Number.isInteger(score) && score >= 0 && score <= 15;
}

// The higher touch count wins. Equal scores are not a result, so the bout
// stays undecided until one fencer is ahead.
function winnerFromScores(match: PlayoffMatch): number | null | undefined {
  if (match.firstScore === undefined || match.secondScore === undefined) {
    return undefined;
  }
  if (match.firstScore === match.secondScore) {
    return null;
  }
  return match.firstScore > match.secondScore ? match.firstId : match.secondId;
}

// A bout recorded under the old tap-to-win rule can name the lower score
// as the winner. Once both touches exist, the higher one advances. A bout
// with no scores keeps whatever winner it already has.
export function alignPlayoffWinners(playoff: Playoff): Playoff {
  let changed = false;
  const matches = playoff.matches.map((match) => {
    const winnerId = winnerFromScores(match);
    if (winnerId === undefined || winnerId === match.winnerId) {
      return match;
    }
    changed = true;
    return { ...match, winnerId };
  });
  if (!changed) {
    return playoff;
  }
  return { ...playoff, matches: propagatePlayoffWinners(matches) };
}

// Records one fencer's touches. The winner is not chosen until both scores
// exist, and then only the higher one advances.
export function setPlayoffScore(
  playoff: Playoff,
  matchId: number,
  participantId: number,
  score: number,
): Playoff {
  if (!isTouchCount(score)) {
    return playoff;
  }

  const match = playoff.matches.find((item) => item.id === matchId);
  if (!match) {
    return playoff;
  }

  const field =
    match.firstId === participantId
      ? "firstScore"
      : match.secondId === participantId
        ? "secondScore"
        : null;
  if (field === null) {
    return playoff;
  }

  const nextMatch: PlayoffMatch = { ...match, [field]: score };
  const winnerId = winnerFromScores(nextMatch);
  const resolvedWinner = winnerId === undefined ? match.winnerId : winnerId;
  if (nextMatch[field] === match[field] && resolvedWinner === match.winnerId) {
    return playoff;
  }

  const matches = playoff.matches.map((item) =>
    item.id === matchId ? { ...nextMatch, winnerId: resolvedWinner } : item,
  );
  if (resolvedWinner === match.winnerId) {
    return { ...playoff, matches };
  }
  return { ...playoff, matches: propagatePlayoffWinners(matches) };
}
