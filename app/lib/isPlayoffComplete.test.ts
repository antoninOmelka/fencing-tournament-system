import { describe, expect, it } from "vitest";
import { Participant } from "../types/participant";
import { generatePlayoff } from "./generatePlayoff";
import { formatPlayoffPlace, isPlayoffComplete } from "./isPlayoffComplete";
import { setPlayoffScore } from "./setPlayoffScore";
import { setPlayoffWinner } from "./setPlayoffWinner";

function scoreReadyBouts(
  playoff: ReturnType<typeof generatePlayoff>,
): ReturnType<typeof generatePlayoff> {
  let current = playoff;
  for (let guard = 0; guard < current.matches.length; guard += 1) {
    const match = current.matches.find(
      (item) =>
        item.firstId !== null &&
        item.secondId !== null &&
        item.winnerId === null,
    );
    if (!match || match.firstId === null || match.secondId === null) {
      break;
    }
    current = setPlayoffScore(current, match.id, match.firstId, 15);
    current = setPlayoffScore(current, match.id, match.secondId, 10);
  }
  return current;
}

function makeSeededField(count: number): Participant[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `P${index + 1}`,
    year: 2000,
    club: `Club${index + 1}`,
    ranking: index + 1,
  }));
}

describe("isPlayoffComplete", () => {
  it("stays incomplete until every bout has unequal scores", () => {
    let playoff = generatePlayoff(makeSeededField(4));
    expect(isPlayoffComplete(playoff)).toBe(false);

    playoff = scoreReadyBouts(playoff);

    expect(isPlayoffComplete(playoff)).toBe(true);
  });

  it("does not treat a winner without scores as a finished bout", () => {
    let playoff = generatePlayoff(makeSeededField(2));
    playoff = setPlayoffWinner(playoff, playoff.matches[0].id, 1);

    expect(isPlayoffComplete(playoff)).toBe(false);
  });

  it("accepts a bye without a score", () => {
    const playoff = scoreReadyBouts(generatePlayoff(makeSeededField(3)));

    expect(isPlayoffComplete(playoff)).toBe(true);
  });

  it("rejects a draw", () => {
    let playoff = generatePlayoff(makeSeededField(2));
    const match = playoff.matches[0];
    playoff = setPlayoffScore(playoff, match.id, match.firstId!, 10);
    playoff = setPlayoffScore(playoff, match.id, match.secondId!, 10);

    expect(isPlayoffComplete(playoff)).toBe(false);
  });
});

describe("formatPlayoffPlace", () => {
  it("marks both shared third places as 3T", () => {
    expect(formatPlayoffPlace(1)).toBe("1");
    expect(formatPlayoffPlace(2)).toBe("2");
    expect(formatPlayoffPlace(3)).toBe("3T");
    expect(formatPlayoffPlace(5)).toBe("5");
  });
});
