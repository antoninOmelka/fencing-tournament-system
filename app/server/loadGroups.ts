import { presentGroups } from "@/app/lib/presentGroups";
import { Group } from "@/app/types/group";
import { readGroups } from "./repositories/groups";
import { readParticipants } from "./repositories/participants";

// Groups are stored with raw participant copies and the match records only.
// Everything derived — fresh identity fields, computed stats, and the results
// matrix view — is applied here on every read, so nothing stale can be served.
export function loadGroups(): Group[] {
  return presentGroups(readGroups(), readParticipants());
}
