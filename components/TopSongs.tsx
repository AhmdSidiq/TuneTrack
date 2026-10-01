"use client";

import { useEffect, useState } from "react";

type TopSong = {
  rank: number;
  id: number;
  title: string;
  artist: string;
  playCount: number;
  listeningHours: number;
};

export default function TopSongs() {
  const [songs, setSongs] = useState<TopSong[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTopSongs() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/all-time/top-songs", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Failed to fetch top songs");
        }

        setSongs((data.songs ?? []).slice(0, 5));
      } catch (error) {
        console.error("Failed to fetch top songs:", error);

        setError(error instanceof Error ? error.message : "Failed to load top songs");
      } finally {
        setLoading(false);
      }
    }

    fetchTopSongs();
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="flex items-center gap-4 rounded-xl p-3">
            <div className="h-6 w-8 animate-pulse rounded bg-zinc-800" />

            <div className="min-w-0 flex-1">
              <div className="h-4 w-40 animate-pulse rounded bg-zinc-800" />
              <div className="mt-2 h-3 w-24 animate-pulse rounded bg-zinc-800" />
            </div>

            <div className="h-8 w-16 animate-pulse rounded bg-zinc-800" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
        <p className="text-sm text-red-400">Failed to load top songs.</p>
      </div>
    );
  }

  if (songs.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-zinc-500">No listening history yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {songs.map((song, index) => (
        <div key={song.id} className="flex items-center gap-4 rounded-xl p-3 transition hover:bg-zinc-800">
          {/* Rank */}
          <div className="w-8 text-center text-lg font-bold text-zinc-500">{String(index + 1).padStart(2, "0")}</div>

          {/* Song info */}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-white">{song.title}</p>

            <p className="truncate text-sm text-zinc-400">{song.artist}</p>
          </div>

          {/* Stats */}
          <div className="shrink-0 text-right">
            <p className="text-sm font-medium text-white">{song.playCount.toLocaleString("en-US")} plays</p>

            <p className="text-xs text-zinc-500">{song.listeningHours.toFixed(2)}h</p>
          </div>
        </div>
      ))}
    </div>
  );
}
