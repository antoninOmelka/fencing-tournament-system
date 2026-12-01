import { describe, expect, it } from "vitest";
import { Participant } from "../types/participant";
import { generatePlayoff } from "./generatePlayoff";
import { alignPlayoffWinners, setPlayoffScore } from "./setPlayoffScore";
import { setPlayoffWinner } from "./setPlayoffWinner";

function makeSeededField(count: number): Participant[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `P${index + 1}`,
    year: 2000,
    club: `Club${index + 1}`,
    ranking: index + 1,
  }));
}

describe("setPlayoffScore", () => {
  it("leaves the bout undecided until both scores are in", () => {
    let playoff = generatePlayoff(makeSeededField(2));
    const match = playoff.matches[0];

    playoff = setPlayoffScore(playoff, match.id, 1, 10);

    expect(playoff.matches[0]).toMatchObject({
      winnerId: null,
      firstScore: 10,
    });
    expect(playoff.matches[0].secondScore).toBeUndefined();
  });

  it("advances whoever has the higher score", () => {
    let playoff = generatePlayoff(makeSeededField(2));
    const match = playoff.matches[0];
    playoff = setPlayoffScore(playoff, match.id, 1, 10);
    playoff = setPlayoffScore(playoff, match.id, 2, 15);

    expect(playoff.matches[0]).toMatchObject({
      winnerId: 2,
      firstScore: 10,
      secondScore: 15,
    });
  });

  it("sends the higher score into the next round", () => {
    let playoff = generatePlayoff(makeSeededField(4));
    const semi = playoff.matches.find(
      (match) => match.round === 1 && match.slot === 0,
    )!;
    playoff = setPlayoffScore(playoff, semi.id, semi.firstId!, 10);
    playoff = setPlayoffScore(playoff, semi.id, semi.secondId!, 15);

    const final = playoff.matches.find((match) => match.round === 2)!;
    expect(final.firstId).toBe(semi.secondId);
  });

  it("clears the winner when the two scores are equal", () => {
    let playoff = generatePlayoff(makeSeededField(2));
    const match = playoff.matches[0];
    playoff = setPlayoffWinner(playoff, match.id, 1);
    playoff = setPlayoffScore(playoff, match.id, 1, 12);
    playoff = setPlayoffScore(playoff, match.id, 2, 12);

    expect(playoff.matches[0]).toMatchObject({
      winnerId: null,
      firstScore: 12,
      secondScore: 12,
    });
  });

  it("returns the same playoff when the score does not change", () => {
    let playoff = generatePlayoff(makeSeededField(2));
    const match = playoff.matches[0];
    playoff = setPlayoffScore(playoff, match.id, 1, 15);

    expect(setPlayoffScore(playoff, match.id, 1, 15)).toBe(playoff);
  });

  it("ignores a score outside 0–15 or a fencer who is not in the match", () => {
    const playoff = generatePlayoff(makeSeededField(2));
    const match = playoff.matches[0];

    expect(setPlayoffScore(playoff, match.id, 1, 16)).toBe(playoff);
    expect(setPlayoffScore(playoff, match.id, 1, -1)).toBe(playoff);
    expect(setPlayoffScore(playoff, match.id, 99, 10)).toBe(playoff);
  });

  it("corrects a stored winner who has the lower score", () => {
    let playoff = generatePlayoff(makeSeededField(4));
    const semi = playoff.matches.find(
      (match) => match.round === 1 && match.slot === 0,
    )!;
    playoff = setPlayoffWinner(playoff, semi.id, semi.firstId!);
    playoff = {
      ...playoff,
      matches: playoff.matches.map((match) =>
        match.id === semi.id
          ? { ...match, firstScore: 4, secondScore: 12 }
          : match,
      ),
    };

    const aligned = alignPlayoffWinners(playoff);
    const updatedSemi = aligned.matches.find((match) => match.id === semi.id)!;
    const final = aligned.matches.find((match) => match.round === 2)!;

    expect(updatedSemi.winnerId).toBe(semi.secondId);
    expect(final.firstId).toBe(semi.secondId);
  });

  it("leaves a winner in place while the scores are still missing", () => {
    let playoff = generatePlayoff(makeSeededField(2));
    const match = playoff.matches[0];
    playoff = setPlayoffWinner(playoff, match.id, 1);

    expect(alignPlayoffWinners(playoff)).toBe(playoff);
  });

  it("drops scores downstream when an earlier winner is corrected", () => {
    let playoff = generatePlayoff(makeSeededField(4));
    const semi = playoff.matches.find((match) => match.round === 1)!;
    playoff = setPlayoffWinner(playoff, semi.id, semi.firstId!);
    const final = playoff.matches.find((match) => match.round === 2)!;
    playoff = setPlayoffWinner(playoff, playoff.matches[1].id, 2);
    playoff = setPlayoffScore(playoff, final.id, semi.firstId!, 15);
    playoff = setPlayoffScore(playoff, final.id, 2, 10);

    playoff = setPlayoffWinner(playoff, semi.id, semi.secondId!);

    const updatedFinal = playoff.matches.find((match) => match.round === 2)!;
    expect(updatedFinal.winnerId).toBeNull();
    expect(updatedFinal.firstScore).toBeUndefined();
    expect(updatedFinal.secondScore).toBeUndefined();
  });
});
