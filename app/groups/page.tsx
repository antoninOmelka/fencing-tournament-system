"use client";

import "@/app/styles/global/global.css";

import { useState } from "react";
import Link from "next/link";
import GroupTable from "../components/GroupTable/GroupTable";
import Loading from "../components/Loading/Loading";
import RegenerateGroupsModal from "../components/RegenerateGroupsModal/RegenerateGroupsModal";
import { StyledButton } from "../styles/shared/buttons";
import { areGroupsComplete } from "../lib/areGroupsComplete";
import { toGroupTableView } from "../lib/toGroupTableView";
import { openGroupsPdf } from "../lib/openGroupsPdf";
import MissingFieldsModal from "../components/MissingFieldsModal/MissingFieldsModal";
import { useGroups } from "../hooks/useGroups";
import { useSnackbar } from "../hooks/useSnackbar";
import {
  countMissingParticipantFields,
  missingParticipantFieldsMessage,
  MissingParticipantFields,
} from "../lib/missingParticipantFields";
import { getParticipants } from "../services/participants";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import GroupsIcon from "@mui/icons-material/Groups";
import PrintIcon from "@mui/icons-material/Print";
import { CircularProgress } from "@mui/material";

function GroupTablesView() {
  const { groups, isLoading, isSaving, generateGroups } = useGroups();
  const { showSnackbar } = useSnackbar();
  const [regenerateModalOpen, setRegenerateModalOpen] = useState(false);
  const [missingFields, setMissingFields] =
    useState<MissingParticipantFields | null>(null);
  // Set once the user has already agreed to discard, so the missing-details
  // question does not ask about discarding a second time.
  const [discardAccepted, setDiscardAccepted] = useState(false);
  const groupsComplete = areGroupsComplete(groups);

  if (isLoading) {
    return <Loading />;
  }

  async function checkMissingFields(alreadyDiscarded: boolean): Promise<void> {
    try {
      const participants = await getParticipants();
      const missing = countMissingParticipantFields(participants);
      if (missing.missingYear > 0 || missing.missingClub > 0) {
        setDiscardAccepted(alreadyDiscarded || groups.length === 0);
        setMissingFields(missing);
        return;
      }
    } catch (error) {
      console.error(error);
      showSnackbar("Failed to load participants", "error");
      return;
    }
    if (alreadyDiscarded || groups.length === 0) {
      await generateGroups();
      return;
    }
    setRegenerateModalOpen(true);
  }

  function handleGenerateClick(): void {
    if (groupsComplete) {
      setRegenerateModalOpen(true);
      return;
    }
    void checkMissingFields(false);
  }

  async function confirmDiscard(): Promise<void> {
    if (groupsComplete) {
      await checkMissingFields(true);
      return;
    }
    await generateGroups();
  }

  function confirmMissingFields(): void {
    if (discardAccepted) {
      void generateGroups();
      return;
    }
    setRegenerateModalOpen(true);
  }

  async function handlePrint(): Promise<void> {
    try {
      await openGroupsPdf(groups.map(toGroupTableView));
    } catch (error) {
      console.error("Failed to generate PDF:", error);
    }
  }

  return (
    <>
      <div className="secondary-actions-container">
        <h2 className="page-title">Groups</h2>
        <div className="page-actions">
          {groups.length > 0 && (
            <StyledButton
              variant="contained"
              onClick={handlePrint}
              startIcon={<PrintIcon />}
            >
              Print Groups
            </StyledButton>
          )}
          <StyledButton
            variant="contained"
            className={groupsComplete ? "regenerate-done" : undefined}
            onClick={handleGenerateClick}
            disabled={isSaving}
            startIcon={
              isSaving ? (
                <CircularProgress size={16} color="info" />
              ) : (
                <GroupsIcon />
              )
            }
          >
            Generate Groups
          </StyledButton>
          {groupsComplete && (
            <StyledButton
              variant="contained"
              className="results-link"
              component={Link}
              href="/results"
              aria-label="Group results"
            >
              <ArrowForwardIcon />
            </StyledButton>
          )}
        </div>
      </div>
      <div className="groups-container">
        <div>
          {groups.map((group) => (
            <GroupTable key={group.id} view={toGroupTableView(group)} />
          ))}
        </div>
      </div>

      <MissingFieldsModal
        open={missingFields !== null}
        message={
          missingFields ? missingParticipantFieldsMessage(missingFields) : ""
        }
        onClose={() => setMissingFields(null)}
        onConfirm={confirmMissingFields}
      />
      <RegenerateGroupsModal
        open={regenerateModalOpen}
        onClose={() => setRegenerateModalOpen(false)}
        onConfirm={confirmDiscard}
      />
    </>
  );
}

export default GroupTablesView;
