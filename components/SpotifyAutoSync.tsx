"use client";

import { useCallback, useEffect, useRef } from "react";

const AUTO_SYNC_INTERVAL = 30 * 1000; // 30 seconds

export default function SpotifyAutoSync() {
  const syncInProgressRef = useRef(false);

  const runAutoSync = useCallback(async () => {
    // Prevent overlapping sync requests
    if (syncInProgressRef.current) {
      return;
    }

    // Don't sync when the browser tab is hidden
    if (document.visibilityState !== "visible") {
      return;
    }

    syncInProgressRef.current = true;

    try {
      const response = await fetch("/api/spotify/auto-sync", {
        method: "GET",
        cache: "no-store",
      });

      // Spotify is not connected
      if (response.status === 401) {
        return;
      }

      if (!response.ok) {
        console.error("Spotify auto-sync failed:", response.status);

        return;
      }

      const data = await response.json();

      if (!data.success) {
        return;
      }

      console.log(`[Spotify Auto Sync] ${data.inserted ?? 0} new plays, ${data.skipped ?? 0} duplicates`);
    } catch (error) {
      console.error("Spotify auto-sync error:", error);
    } finally {
      syncInProgressRef.current = false;
    }
  }, []);

  useEffect(() => {
    // Sync immediately when TuneTrack is opened
    runAutoSync();

    // Sync every 2 minutes
    const interval = window.setInterval(() => {
      runAutoSync();
    }, AUTO_SYNC_INTERVAL);

    return () => {
      window.clearInterval(interval);
    };
  }, [runAutoSync]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      // When user returns to TuneTrack,
      // immediately check Spotify again.
      if (document.visibilityState === "visible") {
        runAutoSync();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [runAutoSync]);

  return null;
}
