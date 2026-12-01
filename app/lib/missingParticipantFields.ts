import { Participant } from "../types/participant";

export type MissingParticipantFields = {
  missingYear: number;
  missingClub: number;
};

export function countMissingParticipantFields(
  participants: Participant[],
): MissingParticipantFields {
  return {
    missingYear: participants.filter((participant) => participant.year == null)
      .length,
    missingClub: participants.filter(
      (participant) => participant.club.trim() === "",
    ).length,
  };
}

function people(count: number): string {
  return count === 1 ? "1 fencer" : `${count} fencers`;
}

// Only the gaps that exist are mentioned. A fencer missing both is counted
// in each total.
export function missingParticipantFieldsMessage(
  missing: MissingParticipantFields,
): string {
  const parts: string[] = [];
  if (missing.missingYear > 0) {
    const verb = missing.missingYear === 1 ? "has" : "have";
    parts.push(`${people(missing.missingYear)} ${verb} no year of birth`);
  }
  if (missing.missingClub > 0) {
    const verb = missing.missingClub === 1 ? "has" : "have";
    parts.push(`${people(missing.missingClub)} ${verb} no club`);
  }
  return `${parts.join(" and ")}. Do you want to continue?`;
}
