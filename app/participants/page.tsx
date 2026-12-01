"use client";

import "@/app/styles/global/global.css";
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import ParticipantsTable from "../components/ParticipantsTable/ParticipantsTable";
import ConfirmActionModal from "../components/ConfirmActionModal/ConfirmActionModal";
import Loading from "../components/Loading/Loading";
import { StyledButton } from "../styles/shared/buttons";
import { useParticipants } from "../hooks/useParticipants";
import { toParticipantRowViews } from "../lib/toParticipantRowViews";
import { openParticipantsPdf } from "../lib/openParticipantsPdf";
import PrintIcon from "@mui/icons-material/Print";

type PendingAction = "import" | "reset" | "clear";

const CONFIRM: Record<
  PendingAction,
  {
    title: string;
    message: string;
    confirmLabel: string;
    confirmColor: "success" | "error";
  }
> = {
  import: {
    title: "Import tournament results",
    message:
      "Importing replaces the current tournament, including participants, groups, and the playoff. This cannot be undone.",
    confirmLabel: "Import",
    confirmColor: "success",
  },
  reset: {
    title: "Reset results",
    message:
      "This deletes groups, group results, and the playoff. The starting participants stay.",
    confirmLabel: "Reset results",
    confirmColor: "error",
  },
  clear: {
    title: "Delete all data",
    message:
      "This deletes the whole tournament, including every participant. This cannot be undone.",
    confirmLabel: "Delete all data",
    confirmColor: "error",
  },
};

const filledActionSx = { color: "#fff", "&:hover": { color: "#fff" } };

function ParticipantsView() {
  const {
    participants,
    isLoading,
    addParticipant,
    editParticipant,
    removeParticipant,
    importTournament,
    resetResults,
    clearAllData,
  } = useParticipants();
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(
    () => toParticipantRowViews(participants),
    [participants],
  );

  async function handlePrint(): Promise<void> {
    try {
      await openParticipantsPdf(rows);
    } catch (error) {
      console.error("Failed to generate PDF:", error);
    }
  }

  async function handleConfirmed(): Promise<void> {
    if (pendingAction === "import") {
      // The click that confirmed the dialog is still the user gesture, so
      // the file picker opens immediately and nothing is wiped until a file
      // is actually chosen and accepted.
      fileInputRef.current?.click();
      return;
    }
    if (pendingAction === "reset") {
      await resetResults();
      return;
    }
    if (pendingAction === "clear") {
      await clearAllData();
    }
  }

  async function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    try {
      await importTournament(file);
    } catch {
      // The hook already reported the reason.
    }
  }

  if (isLoading) {
    return <Loading />;
  }

  const dialog = pendingAction ? CONFIRM[pendingAction] : null;

  return (
    <>
      <div className="secondary-actions-container">
        <h2 className="page-title">Participants</h2>
        <div className="page-actions">
          <StyledButton
            variant="contained"
            onClick={handlePrint}
            startIcon={<PrintIcon />}
          >
            Print Participants
          </StyledButton>
          <StyledButton
            variant="contained"
            color="success"
            onClick={() => setPendingAction("import")}
            sx={filledActionSx}
          >
            Import tournament results
          </StyledButton>
          <StyledButton
            variant="contained"
            color="error"
            className="reset-results-button"
            onClick={() => setPendingAction("reset")}
            sx={filledActionSx}
          >
            <span className="reset-results-label">
              Reset results
              <span className="reset-results-note">(keep participants)</span>
            </span>
          </StyledButton>
          <StyledButton
            variant="contained"
            color="error"
            onClick={() => setPendingAction("clear")}
            sx={filledActionSx}
          >
            Delete all data
          </StyledButton>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={handleFileChange}
      />
      <div className="group-table table-card">
        <ParticipantsTable
          rows={rows}
          onAdd={addParticipant}
          onUpdate={editParticipant}
          onDelete={removeParticipant}
        />
      </div>
      {dialog && (
        <ConfirmActionModal
          open={pendingAction !== null}
          title={dialog.title}
          message={dialog.message}
          confirmLabel={dialog.confirmLabel}
          confirmColor={dialog.confirmColor}
          onClose={() => setPendingAction(null)}
          onConfirm={handleConfirmed}
        />
      )}
    </>
  );
}

export default ParticipantsView;
