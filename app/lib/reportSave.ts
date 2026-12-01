import { SnackbarSeverity } from "../types/snackbar";
import { SyncStatus } from "./tournamentSync";

export function reportSave(
  showSnackbar: (message: string, severity: SnackbarSeverity) => void,
  syncedMessage: string,
  status: SyncStatus,
): void {
  if (status === "saved-locally") {
    showSnackbar(
      "Saved on this device. It will sync when the connection returns.",
      "warning",
    );
    return;
  }
  showSnackbar(syncedMessage, "success");
}
