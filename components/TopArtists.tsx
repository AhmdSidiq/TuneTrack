"use client";

import { useEffect, useState } from "react";

type TopArtist = {
  rank: number;
  id: number;
  name: string;
  playCount: number;
  listeningHours: number;
};

export default function TopArtists() {
  const [artists, setArtists] = useState<TopArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTopArtists() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/all-time/top-artists", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Failed to fetch top artists");
        }

        setArtists((data.artists ?? []).slice(0, 5));
      } catch (error) {
        console.error("Failed to fetch top artists:", error);

        setError(error instanceof Error ? error.message : "Failed to load top artists");
      } finally {
        setLoading(false);
      }
    }

    fetchTopArtists();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="flex items-center gap-4">
            <div className="h-5 w-6 animate-pulse rounded bg-zinc-800" />

            <div className="h-10 w-10 animate-pulse rounded-full bg-zinc-800" />

            <div className="min-w-0 flex-1">
              <div className="h-4 w-32 animate-pulse rounded bg-zinc-800" />

              <div className="mt-2 h-3 w-24 animate-pulse rounded bg-zinc-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
        <p className="text-sm text-red-400">Failed to load top artists.</p>
      </div>
    );
  }

  if (artists.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-zinc-500">No listening history yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {artists.map((artist, index) => (
        <div key={artist.id} className="flex items-center gap-4">
          {/* Rank */}
          <span className="w-6 text-sm font-medium text-zinc-500">{String(index + 1).padStart(2, "0")}</span>

          {/* Artist Avatar */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-800">🎤</div>

          {/* Artist Info */}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-white">{artist.name}</p>

            <p className="text-sm text-zinc-500">{artist.playCount.toLocaleString("en-US")} plays</p>
          </div>

          {/* Listening Time */}
          <div className="shrink-0 text-right">
            <p className="text-sm font-medium text-white">{artist.listeningHours.toFixed(2)}h</p>

            <p className="text-xs text-zinc-600">listened</p>
          </div>
        </div>
      ))}
    </div>
  );
}
