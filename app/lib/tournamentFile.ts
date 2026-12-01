import { z } from "zod";
import {
  formatValidationIssues,
  groupsSchema,
  participantsListSchema,
  playoffSchema,
} from "./apiSchemas";
import { TournamentRecord, stripGroups } from "./tournamentRecord";

// One finished tournament, as written by Export all and read back by Import.
// Groups carry the bout records (the group results); the playoff carries
// the bracket and its winners. Standings are derived from those on load.
export const tournamentFileSchema = z.object({
  version: z.literal(1),
  participants: participantsListSchema,
  groups: groupsSchema,
  playoff: playoffSchema.nullable(),
});

export type TournamentFile = z.infer<typeof tournamentFileSchema>;

export function buildTournamentFile(record: TournamentRecord): TournamentFile {
  return {
    version: 1,
    participants: record.participants,
    groups: stripGroups(record.groups),
    playoff: record.playoff,
  };
}

export function parseTournamentFile(text: string): TournamentFile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("The file is not valid JSON");
  }

  const parsed = tournamentFileSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(
      `This file is not a tournament export: ${formatValidationIssues(parsed.error)}`,
    );
  }

  return {
    version: 1,
    participants: parsed.data.participants,
    groups: stripGroups(parsed.data.groups),
    playoff: parsed.data.playoff,
  };
}

export function downloadTournamentFile(file: TournamentFile): void {
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tournament-results.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
