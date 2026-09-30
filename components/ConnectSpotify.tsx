"use client";

import { useEffect, useState } from "react";

type SpotifyProfile = {
  id: string;
  display_name: string | null;
  email: string | null;
  country: string | null;
};

export default function ConnectSpotify() {
  const [connected, setConnected] = useState(false);
  const [spotify, setSpotify] = useState<SpotifyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState(false);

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

  const handleDisconnect = async () => {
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
    } catch (error) {
      console.error("Failed to disconnect Spotify:", error);
    } finally {
      setDisconnecting(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="rounded-2xl bg-zinc-900 p-5">
        <p className="text-sm text-zinc-400">Checking Spotify connection...</p>
      </div>
    );
  }

  // Connected state
  if (connected && spotify) {
    return (
      <div className="rounded-2xl bg-zinc-900 p-5">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">Spotify</h2>

          <div className="mt-1 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-green-500" />

            <span className="text-sm text-green-400">Connected</span>
          </div>
        </div>

        <div className="mb-4">
          <p className="font-medium text-white">{spotify.display_name || "Spotify User"}</p>

          {spotify.email && <p className="text-sm text-zinc-400">{spotify.email}</p>}
        </div>

        <p className="text-xs text-zinc-500">Your Spotify account is connected to TuneTrack.</p>

        <button
          onClick={handleDisconnect}
          disabled={disconnecting}
          className="mt-4 rounded-full border border-zinc-700 px-5 py-3 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {disconnecting ? "Disconnecting..." : "Disconnect Spotify"}
        </button>
      </div>
    );
  }

  // Not connected state
  return (
    <div className="rounded-2xl bg-zinc-900 p-5">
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
