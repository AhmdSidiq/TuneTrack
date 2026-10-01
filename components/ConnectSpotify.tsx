"use client";

import { useEffect, useState } from "react";

type SpotifyProfile = {
  id: string;
  display_name: string | null;
  email: string | null;
  country: string | null;
};

type SyncResult = {
  success: boolean;
  spotifyItems: number;
  inserted: number;
  skipped: number;
  error?: string;
};

export default function ConnectSpotify() {
  const [connected, setConnected] = useState(false);
  const [spotify, setSpotify] = useState<SpotifyProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  useEffect(() => {
    async function checkSpotifyStatus() {
      try {
        const response = await fetch("/api/auth/spotify/status", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(`Status request failed: ${response.status}`);
        }

        const data = await response.json();

        setConnected(data.connected);
        setSpotify(data.spotify ?? null);
      } catch (error) {
        console.error("Failed to check Spotify status:", error);

        setConnected(false);
        setSpotify(null);
      } finally {
        setLoading(false);
      }
    }

    checkSpotifyStatus();
  }, []);

  const handleConnect = () => {
    window.location.href = "/api/auth/spotify/login";
  };

  const handleSync = async () => {
    if (syncing) return;

    setSyncing(true);
    setSyncResult(null);
    setSyncError(null);

    try {
      const response = await fetch("/api/auth/spotify/sync", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to sync Spotify listening history");
      }

      setSyncResult(data);
      setLastSyncedAt(new Date());
    } catch (error) {
      console.error("Spotify sync error:", error);

      setSyncError(error instanceof Error ? error.message : "Failed to sync Spotify listening history");
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    if (disconnecting) return;

    setDisconnecting(true);

    try {
      const response = await fetch("/api/auth/spotify/disconnect", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to disconnect Spotify");
      }

      setConnected(false);
      setSpotify(null);

      setSyncResult(null);
      setSyncError(null);
      setLastSyncedAt(null);
    } catch (error) {
      console.error("Failed to disconnect Spotify:", error);
    } finally {
      setDisconnecting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
        <p className="text-sm text-zinc-400">Checking Spotify connection...</p>
      </div>
    );
  }

  if (connected && spotify) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Spotify</h2>

            <div className="mt-1 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <span className="text-sm text-green-400">Connected</span>
            </div>
          </div>

          <div className="rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1">
            <span className="text-xs font-medium text-green-400">Spotify</span>
          </div>
        </div>

        {/* Profile */}
        <div className="mb-5">
          <p className="font-medium text-white">{spotify.display_name || "Spotify User"}</p>

          {spotify.email && <p className="mt-1 text-sm text-zinc-400">{spotify.email}</p>}
        </div>

        {/* Sync Section */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-white">Listening History</p>

              <p className="mt-1 text-sm text-zinc-500">Sync your latest Spotify listening activity.</p>
            </div>

            <button
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex min-w-[130px] items-center justify-center gap-2 rounded-full bg-green-500 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {syncing ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                  Syncing...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 20v-5h-5" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.5 9A7 7 0 0117.5 6.5L20 9" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18.5 15A7 7 0 016.5 17.5L4 15" />
                  </svg>
                  Sync Spotify
                </>
              )}
            </button>
          </div>

          {/* Sync Success */}
          {syncResult && (
            <div className="mt-4 rounded-lg border border-green-500/20 bg-green-500/5 p-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-500/15">
                  <svg
                    className="h-3.5 w-3.5 text-green-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12l4 4L19 6" />
                  </svg>
                </div>

                <div>
                  <p className="text-sm font-medium text-green-400">Sync completed</p>

                  <p className="mt-1 text-xs text-zinc-400">
                    {syncResult.spotifyItems} tracks checked
                    {" · "}
                    {syncResult.inserted} new
                    {" · "}
                    {syncResult.skipped} already synced
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Sync Error */}
          {syncError && (
            <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
              <p className="text-sm font-medium text-red-400">Sync failed</p>

              <p className="mt-1 text-xs text-zinc-400">{syncError}</p>
            </div>
          )}

          {/* Last Synced */}
          {lastSyncedAt && !syncError && (
            <p className="mt-3 text-xs text-zinc-600">
              Last synced at{" "}
              {lastSyncedAt.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}
        </div>

        {/* Description */}
        <p className="mt-4 text-xs text-zinc-500">
          TuneTrack syncs your recently played Spotify tracks and prevents duplicate listening records.
        </p>

        {/* Disconnect */}
        <button
          onClick={handleDisconnect}
          disabled={disconnecting}
          className="mt-4 rounded-full border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {disconnecting ? "Disconnecting..." : "Disconnect Spotify"}
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">Spotify</h2>

        <div className="mt-1 flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
          <span className="text-sm text-red-400">Not Connected</span>
        </div>
      </div>

      <p className="mb-4 text-sm text-zinc-400">Connect your Spotify account to sync your listening data.</p>

      <button
        onClick={handleConnect}
        className="rounded-full bg-green-500 px-5 py-3 font-semibold text-black transition hover:bg-green-400"
      >
        Connect Spotify
      </button>
    </div>
  );
}
