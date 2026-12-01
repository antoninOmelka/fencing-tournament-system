"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  getServerSyncStatus,
  getSyncStatus,
  subscribeSyncStatus,
} from "@/app/lib/syncStatus";
import {
  startConnectivitySync,
  loadTournament,
} from "@/app/lib/tournamentSync";

function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator)) {
    return;
  }
  navigator.serviceWorker.register("/sw.js").catch((error) => {
    console.error("Service worker registration failed:", error);
  });
}

function PwaSetup() {
  const status = useSyncExternalStore(
    subscribeSyncStatus,
    getSyncStatus,
    getServerSyncStatus,
  );

  useEffect(() => {
    registerServiceWorker();
    // Opening the app once while online stores the tournament on the device,
    // so a later visit still has a copy if the network is gone.
    loadTournament().catch(() => undefined);
    return startConnectivitySync();
  }, []);

  if (!status.offline && !status.pending) {
    return null;
  }

  const message = status.offline
    ? status.pending
      ? "Offline. Changes are saved on this device and will sync when the connection returns."
      : "Offline. Showing the copy saved on this device."
    : "Changes saved on this device are waiting to sync.";

  return (
    <div className="offline-banner" role="status">
      {message}
    </div>
  );
}

export default PwaSetup;
