"use client";

import "@/app/styles/global/global.css";

import { useState } from "react";
import Link from "next/link";
import { CircularProgress, MenuItem, TextField } from "@mui/material";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PrintIcon from "@mui/icons-material/Print";
import ReplayIcon from "@mui/icons-material/Replay";

import Loading from "../components/Loading/Loading";
import PlayoffBracket from "../components/PlayoffBracket/PlayoffBracket";
import RegeneratePlayoffModal from "../components/RegeneratePlayoffModal/RegeneratePlayoffModal";
import { StyledButton } from "../styles/shared/buttons";
import { usePlayoff } from "../hooks/usePlayoff";
import { useResults } from "../hooks/useResults";
import { generatePlayoff } from "../lib/generatePlayoff";
import { isPlayoffComplete } from "../lib/isPlayoffComplete";
import { toPlayoffView } from "../lib/toPlayoffView";
import { openPlayoffPdf } from "../lib/openPlayoffPdf";

function PlayoffView() {
  const { participants, isLoading: isLoadingResults } = useResults();
  const {
    playoff,
    isLoading,
    isSaving,
    createPlayoff,
    setScore,
    removePlayoff,
  } = usePlayoff();

  const [advancerCount, setAdvancerCount] = useState<number | null>(null);
  const [regenerateModalOpen, setRegenerateModalOpen] = useState(false);

  if (isLoading || isLoadingResults) {
    return <Loading />;
  }

  if (!playoff) {
    if (participants.length < 2) {
      return (
        <>
          <div className="secondary-actions-container">
            <h2 className="page-title">Playoff</h2>
          </div>
          <p className="playoff-empty">
            At least two ranked participants are needed for a playoff. Generate
            groups and enter their results first.
          </p>
        </>
      );
    }

    const count = advancerCount === null ? participants.length : advancerCount;
    const countOptions = Array.from(
      { length: participants.length - 1 },
      (_, index) => index + 2,
    );
    const preview = generatePlayoff(participants.slice(0, count));

    return (
      <>
        <div className="secondary-actions-container">
          <h2 className="page-title">Playoff</h2>
          <div className="playoff-setup">
            <TextField
              select
              label="Advancing fencers"
              size="small"
              sx={{ width: 180 }}
              value={count}
              onChange={(event) => setAdvancerCount(Number(event.target.value))}
            >
              {countOptions.map((option) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </TextField>
            <StyledButton
              variant="contained"
              onClick={() => createPlayoff(participants.slice(0, count))}
              disabled={isSaving}
              startIcon={
                isSaving ? (
                  <CircularProgress size={16} color="info" />
                ) : (
                  <AccountTreeIcon />
                )
              }
            >
              Generate Playoff
            </StyledButton>
          </div>
        </div>
        <h2 className="playoff-preview-title">Preview</h2>
        <div className="group-card">
          <PlayoffBracket view={toPlayoffView(preview)} />
        </div>
      </>
    );
  }

  async function handlePrint(): Promise<void> {
    if (!playoff) return;
    try {
      await openPlayoffPdf(toPlayoffView(playoff));
    } catch (error) {
      console.error("Failed to generate PDF:", error);
    }
  }

  const playoffComplete = isPlayoffComplete(playoff);

  return (
    <>
      <div className="secondary-actions-container">
        <h2 className="page-title">Playoff</h2>
        <div className="page-actions">
          <StyledButton
            variant="contained"
            onClick={handlePrint}
            startIcon={<PrintIcon />}
          >
            Print Playoff
          </StyledButton>
          <StyledButton
            variant="contained"
            className={playoffComplete ? "regenerate-done" : undefined}
            onClick={() => setRegenerateModalOpen(true)}
            disabled={isSaving}
            startIcon={<ReplayIcon />}
          >
            Regenerate Playoff
          </StyledButton>
          {playoffComplete && (
            <StyledButton
              variant="contained"
              className="results-link"
              component={Link}
              href="/playoff-results"
              aria-label="Playoff results"
            >
              <ArrowForwardIcon />
            </StyledButton>
          )}
        </div>
      </div>
      <div className="group-card">
        <PlayoffBracket view={toPlayoffView(playoff)} onScore={setScore} />
      </div>

      <RegeneratePlayoffModal
        open={regenerateModalOpen}
        onClose={() => setRegenerateModalOpen(false)}
        onConfirm={removePlayoff}
      />
    </>
  );
}

export default PlayoffView;
