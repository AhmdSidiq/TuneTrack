"use client";

import { useEffect, useState } from "react";

type TopSong = {
  songId: number;
  title: string;
  artist: string;
  playCount: number;
  listeningHours: number;
};

export default function TopSongs() {
  const [songs, setSongs] = useState<TopSong[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTopSongs() {
      try {
        const response = await fetch("/api/top-songs");

        if (!response.ok) {
          throw new Error("Failed to fetch top songs");
        }

        const data = await response.json();
        setSongs(data);
      } catch (error) {
        console.error("Error fetching top songs:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchTopSongs();
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl bg-zinc-900 p-6">
        <h2 className="mb-5 text-lg font-semibold text-white">Top Songs</h2>

        <p className="text-sm text-zinc-400">Loading songs...</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-zinc-900 p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Top Songs</h2>

          <p className="text-sm text-zinc-400">Based on your listening history</p>
        </div>
      </div>

      <div className="space-y-3">
        {songs.slice(0, 5).map((song, index) => (
          <div key={song.songId} className="flex items-center gap-4 rounded-xl p-3 transition hover:bg-zinc-800">
            {/* Rank */}
            <div className="w-8 text-center text-lg font-bold text-zinc-500">{index + 1}</div>

            {/* Song info */}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-white">{song.title}</p>

              <p className="truncate text-sm text-zinc-400">{song.artist}</p>
            </div>

            {/* Stats */}
            <div className="text-right">
              <p className="text-sm font-medium text-white">{song.playCount} plays</p>

              <p className="text-xs text-zinc-500">{song.listeningHours}h</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
