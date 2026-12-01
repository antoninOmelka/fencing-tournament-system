"use client";

import "@/app/styles/global/global.css";

import { useMemo } from "react";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";

import Loading from "../components/Loading/Loading";
import PlayoffStandingsTable from "../components/PlayoffStandingsTable/PlayoffStandingsTable";
import { StyledButton } from "../styles/shared/buttons";
import { usePlayoff } from "../hooks/usePlayoff";
import { useSnackbar } from "../hooks/useSnackbar";
import { computePlayoffStandings } from "../lib/computePlayoffStandings";
import { openPlayoffResultsPdf } from "../lib/openPlayoffResultsPdf";
import {
  buildTournamentFile,
  downloadTournamentFile,
} from "../lib/tournamentFile";
import { loadTournament } from "../lib/tournamentSync";

function PlayoffResultsView() {
  const { playoff, isLoading } = usePlayoff();
  const { showSnackbar } = useSnackbar();

  const standings = useMemo(
    () => (playoff ? computePlayoffStandings(playoff) : []),
    [playoff],
  );

  async function handlePrint(): Promise<void> {
    try {
      await openPlayoffResultsPdf(standings);
    } catch (error) {
      console.error("Failed to generate PDF:", error);
    }
  }

  async function handleExport(): Promise<void> {
    try {
      const record = await loadTournament();
      downloadTournamentFile(buildTournamentFile(record));
      showSnackbar("Tournament exported", "success");
    } catch (error) {
      console.error("Failed to export tournament:", error);
      showSnackbar("Failed to export tournament", "error");
    }
  }

  if (isLoading) {
    return <Loading />;
  }

  return (
    <>
      <div className="secondary-actions-container">
        <h2 className="page-title">Playoff Results</h2>
        {standings.length > 0 && (
          <div className="page-actions">
            <StyledButton
              variant="contained"
              onClick={handlePrint}
              startIcon={<PrintIcon />}
            >
              Print Playoff Results
            </StyledButton>
            <StyledButton
              variant="contained"
              onClick={handleExport}
              startIcon={<DownloadIcon />}
            >
              Export all
            </StyledButton>
          </div>
        )}
      </div>
      {standings.length > 0 ? (
        <div className="group-table table-card">
          <PlayoffStandingsTable rows={standings} />
        </div>
      ) : (
        <p className="playoff-empty">
          Final standings appear once the playoff final is decided.
        </p>
      )}
    </>
  );
}

export default PlayoffResultsView;
