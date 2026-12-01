"use client";

import { useCallback, useEffect, useState } from "react";
import { Participant } from "../types/participant";
import { ParticipantInputs } from "../types/participantInputs";
import {
  getParticipants,
  updateParticipant,
  deleteParticipant,
} from "../services/participants";
import {
  clearTournament,
  importTournamentFile,
  resetTournamentResults,
} from "../services/tournament";
import { parseTournamentFile } from "../lib/tournamentFile";
import { starterParticipant } from "../lib/tournamentRecord";
import { reportSave } from "../lib/reportSave";
import { useSnackbar } from "./useSnackbar";

export function useParticipants() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { showSnackbar } = useSnackbar();

  useEffect(() => {
    async function fetchParticipants() {
      try {
        const data = await getParticipants();
        setParticipants(data);
      } catch (error) {
        console.error(error);
        showSnackbar("Failed to load participants", "error");
      } finally {
        setIsLoading(false);
      }
    }

    fetchParticipants();
  }, [showSnackbar]);

  const addParticipant = useCallback(
    async (data: ParticipantInputs) => {
      try {
        const newParticipant: Participant = { id: Date.now(), ...data };
        const status = await updateParticipant(newParticipant);
        setParticipants((prev) => [...prev, newParticipant]);
        reportSave(showSnackbar, "Participant added", status);
      } catch (error) {
        console.error("Failed to add participant:", error);
        showSnackbar("Failed to add participant", "error");
      }
    },
    [showSnackbar],
  );

  const editParticipant = useCallback(
    async (id: number, data: ParticipantInputs) => {
      try {
        const updatedParticipant = { ...data, id };
        const status = await updateParticipant(updatedParticipant);
        setParticipants((prev) =>
          prev.map((participant) =>
            participant.id === id ? updatedParticipant : participant,
          ),
        );
        reportSave(showSnackbar, "Participant updated", status);
      } catch (error) {
        console.error("Failed to update participant:", error);
        showSnackbar("Failed to update participant", "error");
      }
    },
    [showSnackbar],
  );

  const removeParticipant = useCallback(
    async (id: number) => {
      try {
        const status = await deleteParticipant(String(id));
        setParticipants((prev) =>
          prev.filter((participant) => participant.id !== id),
        );
        reportSave(showSnackbar, "Participant deleted", status);
      } catch (error) {
        console.error("Failed to delete participant:", error);
        showSnackbar("Failed to delete participant", "error");
      }
    },
    [showSnackbar],
  );

  const importTournament = useCallback(
    async (file: File) => {
      try {
        const data = parseTournamentFile(await file.text());
        const status = await importTournamentFile(data);
        setParticipants(data.participants);
        reportSave(showSnackbar, "Tournament imported", status);
      } catch (error) {
        console.error("Failed to import tournament:", error);
        showSnackbar(
          error instanceof Error && error.message
            ? error.message
            : "Failed to import tournament",
          "error",
        );
        throw error;
      }
    },
    [showSnackbar],
  );

  const resetResults = useCallback(async () => {
    try {
      const status = await resetTournamentResults();
      setParticipants((current) => current.map(starterParticipant));
      reportSave(showSnackbar, "Results reset", status);
    } catch (error) {
      console.error("Failed to reset results:", error);
      showSnackbar("Failed to reset results", "error");
      throw error;
    }
  }, [showSnackbar]);

  const clearAllData = useCallback(async () => {
    try {
      const status = await clearTournament();
      setParticipants([]);
      reportSave(showSnackbar, "All data deleted", status);
    } catch (error) {
      console.error("Failed to delete tournament data:", error);
      showSnackbar("Failed to delete tournament data", "error");
      throw error;
    }
  }, [showSnackbar]);

  return {
    participants,
    isLoading,
    addParticipant,
    editParticipant,
    removeParticipant,
    importTournament,
    resetResults,
    clearAllData,
  };
}
