"use client";

import { useEffect, useState } from "react";

import Sidebar from "@/components/Sidebar";
import dynamic from "next/dynamic";
import TopSongs from "@/components/TopSongs";
import TopArtists from "@/components/TopArtists";
import ConnectSpotify from "@/components/ConnectSpotify";

type DashboardStats = {
  listeningHours: number;
  uniqueSongs: number;
  uniqueArtists: number;
  totalPlays: number;
};

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const ListeningChart = dynamic(() => import("@/components/ListeningChart"), {
    ssr: false,
    loading: () => (
      <div className="flex h-[300px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-700 border-t-zinc-300" />
          Loading listening activity...
        </div>
      </div>
    ),
  });

  useEffect(() => {
    async function fetchDashboardStats() {
      try {
        setLoadingStats(true);
        setStatsError(null);

        const response = await fetch("/api/dashboard/stats", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Failed to load dashboard statistics");
        }

        setStats(data.stats);
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);

        setStatsError(error instanceof Error ? error.message : "Failed to load dashboard statistics");
      } finally {
        setLoadingStats(false);
      }
    }

    fetchDashboardStats();
  }, []);

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("en-US").format(value);
  };

  const formatHours = (value: number) => {
    return `${value.toLocaleString("en-US", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}h`;
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <Sidebar />

      <main className="ml-64 p-8">
        {/* Header */}
        <div>
          <p className="text-sm font-medium text-green-400">YOUR MUSIC</p>

          <h1 className="mt-2 text-3xl font-bold">Good evening 👋</h1>

          <p className="mt-2 text-zinc-400">Here's your music journey.</p>
        </div>

        {/* Spotify */}
        <div className="mt-6">
          <ConnectSpotify />
        </div>

        {/* Statistics */}
        {/* Statistics */}
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {/* Listening Time */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="text-sm text-zinc-400">Listening Time</p>

            {loadingStats ? (
              <div className="mt-3 h-9 w-28 animate-pulse rounded bg-zinc-800" />
            ) : statsError ? (
              <h2 className="mt-2 text-sm font-medium text-red-400">Failed to load</h2>
            ) : (
              <h2 className="mt-2 text-3xl font-bold">{formatHours(stats?.listeningHours ?? 0)}</h2>
            )}

            <p className="mt-2 text-sm text-green-400">All time</p>
          </div>

          {/* Total Plays */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="text-sm text-zinc-400">Total Plays</p>

            {loadingStats ? (
              <div className="mt-3 h-9 w-28 animate-pulse rounded bg-zinc-800" />
            ) : statsError ? (
              <h2 className="mt-2 text-sm font-medium text-red-400">Failed to load</h2>
            ) : (
              <h2 className="mt-2 text-3xl font-bold">{formatNumber(stats?.totalPlays ?? 0)}</h2>
            )}

            <p className="mt-2 text-sm text-zinc-500">All listening events</p>
          </div>

          {/* Songs */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="text-sm text-zinc-400">Songs</p>

            {loadingStats ? (
              <div className="mt-3 h-9 w-24 animate-pulse rounded bg-zinc-800" />
            ) : statsError ? (
              <h2 className="mt-2 text-sm font-medium text-red-400">Failed to load</h2>
            ) : (
              <h2 className="mt-2 text-3xl font-bold">{formatNumber(stats?.uniqueSongs ?? 0)}</h2>
            )}

            <p className="mt-2 text-sm text-zinc-500">Unique songs</p>
          </div>

          {/* Artists */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="text-sm text-zinc-400">Artists</p>

            {loadingStats ? (
              <div className="mt-3 h-9 w-24 animate-pulse rounded bg-zinc-800" />
            ) : statsError ? (
              <h2 className="mt-2 text-sm font-medium text-red-400">Failed to load</h2>
            ) : (
              <h2 className="mt-2 text-3xl font-bold">{formatNumber(stats?.uniqueArtists ?? 0)}</h2>
            )}

            <p className="mt-2 text-sm text-zinc-500">Unique artists</p>
          </div>
        </div>

        {/* Stats error */}
        {statsError && (
          <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3">
            <p className="text-sm text-red-400">Dashboard statistics could not be loaded: {statsError}</p>
          </div>
        )}

        {/* Listening Activity */}
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="mb-6">
            <h2 className="text-lg font-semibold">Listening Activity</h2>

            <p className="mt-1 text-sm text-zinc-500">Your listening time throughout the year</p>
          </div>

          <ListeningChart />
        </section>

        {/* Bottom Section */}
        <div className="mt-6 grid grid-cols-2 gap-6">
          {/* Top Songs */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold">Top Songs</h2>

              <p className="mt-1 text-sm text-zinc-500">Your most played songs</p>
            </div>

            <TopSongs />
          </section>

          {/* Top Artists */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold">Top Artists</h2>

              <p className="mt-1 text-sm text-zinc-500">Artists you listen to the most</p>
            </div>

            <TopArtists />
          </section>
        </div>
      </main>
    </div>
  );
}
