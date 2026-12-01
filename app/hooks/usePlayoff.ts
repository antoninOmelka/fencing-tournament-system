"use client";

import { useEffect, useRef, useState } from "react";
import { Participant } from "../types/participant";
import { Playoff } from "../types/playoff";
import { deletePlayoff, getPlayoff, postPlayoff } from "../services/playoff";
import { generatePlayoff } from "../lib/generatePlayoff";
import { reportSave } from "../lib/reportSave";
import { alignPlayoffWinners, setPlayoffScore } from "../lib/setPlayoffScore";
import { SyncStatus } from "../lib/tournamentSync";
import { useSnackbar } from "./useSnackbar";

export function usePlayoff() {
  const [playoff, setPlayoff] = useState<Playoff | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const { showSnackbar } = useSnackbar();
  // saves run one after another so a score tap cannot overwrite the winner
  // that was just chosen
  const latest = useRef<Playoff | null>(null);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    async function fetchPlayoff() {
      try {
        const data = await getPlayoff();
        const aligned = data ? alignPlayoffWinners(data) : null;
        latest.current = aligned;
        setPlayoff(aligned);
        if (data && aligned && aligned !== data) {
          await postPlayoff(aligned);
        }
      } catch (error) {
        console.error(error);
        showSnackbar("Failed to load playoff", "error");
      } finally {
        setIsLoading(false);
      }
    }

    fetchPlayoff();
  }, [showSnackbar]);

  function enqueue(task: () => Promise<void>): void {
    queue.current = queue.current.then(task).catch((error: unknown) => {
      console.error(error);
    });
  }

  async function persist(
    updated: Playoff,
    message: string | null,
  ): Promise<void> {
    try {
      setIsSaving(true);
      const status = await postPlayoff(updated);
      reportScoreSave(showSnackbar, message, status);
    } catch (error) {
      console.error("Failed to save playoff:", error);
      showSnackbar("Failed to save match result", "error");
    } finally {
      setIsSaving(false);
    }
  }

  async function createPlayoff(
    seededParticipants: Participant[],
  ): Promise<void> {
    enqueue(async () => {
      try {
        setIsSaving(true);
        const newPlayoff = generatePlayoff(seededParticipants);
        const status = await postPlayoff(newPlayoff);
        latest.current = newPlayoff;
        setPlayoff(newPlayoff);
        reportSave(showSnackbar, "Playoff generated", status);
      } catch (error) {
        console.error("Failed to create playoff:", error);
        showSnackbar("Failed to generate playoff", "error");
      } finally {
        setIsSaving(false);
      }
    });
  }

  function setScore(
    matchId: number,
    participantId: number,
    score: number,
  ): void {
    enqueue(async () => {
      const current = latest.current;
      if (!current) return;
      const updated = setPlayoffScore(current, matchId, participantId, score);
      if (updated === current) return;
      const match = updated.matches.find((item) => item.id === matchId);
      const bothScores =
        match?.firstScore !== undefined && match.secondScore !== undefined;
      latest.current = updated;
      setPlayoff(updated);
      await persist(updated, bothScores ? "Match result saved" : null);
    });
  }

  async function removePlayoff(): Promise<void> {
    enqueue(async () => {
      try {
        setIsSaving(true);
        const status = await deletePlayoff();
        latest.current = null;
        setPlayoff(null);
        reportSave(showSnackbar, "Playoff deleted", status);
      } catch (error) {
        console.error("Failed to delete playoff:", error);
        showSnackbar("Failed to delete playoff", "error");
      } finally {
        setIsSaving(false);
      }
    });
  }

  return {
    playoff,
    isLoading,
    isSaving,
    createPlayoff,
    setScore,
    removePlayoff,
  };
}

// A touch count is saved quietly. An offline save still warns, because the
// number would otherwise look stored while it is only on this device.
function reportScoreSave(
  showSnackbar: (
    message: string,
    severity: "success" | "warning" | "error",
  ) => void,
  message: string | null,
  status: SyncStatus,
): void {
  if (message === null && status === "synced") {
    return;
  }
  reportSave(showSnackbar, message ?? "Match result saved", status);
}
