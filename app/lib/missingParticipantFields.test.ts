import { describe, expect, it } from "vitest";
import { Participant } from "../types/participant";
import {
  countMissingParticipantFields,
  missingParticipantFieldsMessage,
} from "./missingParticipantFields";

function fencer(id: number, year: number | null, club: string): Participant {
  return { id, name: `P${id}`, year, club, ranking: id };
}

describe("countMissingParticipantFields", () => {
  it("counts missing years and clubs separately", () => {
    const participants = [
      fencer(1, null, ""),
      fencer(2, null, "Sokol"),
      fencer(3, 2000, "  "),
      fencer(4, 1999, "Dukla"),
    ];

    expect(countMissingParticipantFields(participants)).toEqual({
      missingYear: 2,
      missingClub: 2,
    });
  });
});

describe("missingParticipantFieldsMessage", () => {
  it("mentions only the field that is missing", () => {
    expect(
      missingParticipantFieldsMessage({ missingYear: 1, missingClub: 0 }),
    ).toBe("1 fencer has no year of birth. Do you want to continue?");
    expect(
      missingParticipantFieldsMessage({ missingYear: 0, missingClub: 3 }),
    ).toBe("3 fencers have no club. Do you want to continue?");
  });

  it("mentions both gaps when both exist", () => {
    expect(
      missingParticipantFieldsMessage({ missingYear: 4, missingClub: 2 }),
    ).toBe(
      "4 fencers have no year of birth and 2 fencers have no club. Do you want to continue?",
    );
  });
});
