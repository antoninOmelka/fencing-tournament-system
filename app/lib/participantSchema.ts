import { z } from "zod";

export const maxParticipantYear = new Date().getFullYear();

// Empty is allowed. A filled year still has to be a whole year in range.
// Checked before coerce, because Number("") is 0 and would fail the range.
const optionalYear = z
  .union([
    z.literal(""),
    z.null(),
    z.undefined(),
    z.coerce
      .number()
      .min(1900)
      .max(maxParticipantYear)
      .refine((val) => Number.isInteger(val)),
  ])
  .transform((value) =>
    value === "" || value === null || value === undefined ? null : value,
  );

export const participantSchema = z.object({
  name: z.string().min(1).max(25),
  year: optionalYear,
  club: z.string().trim().max(25),
  ranking: z.coerce
    .number()
    .min(1)
    .max(999)
    .refine((val) => Number.isInteger(val)),
});
