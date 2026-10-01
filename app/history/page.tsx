"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock3, Music2, Search, SkipForward } from "lucide-react";
import Sidebar from "@/components/Sidebar";

type HistoryItem = {
  id: number;
  playedAt: string;

  song: {
    id: number;
    title: string;
    artist: string;
    album: string | null;
    spotifyUri: string | null;
  };

  listenedMs: number;
  msPlayed: number;
  estimatedMsPlayed: number;

  platform: string;
  skipped: boolean;
  shuffle: boolean;
};

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
};

function formatDuration(ms: number) {
  if (!ms || ms < 1000) return "0:00";

  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function formatTime(dateString: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateString));
}

function formatDate(dateString: string) {
  const date = new Date(dateString);

  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getDateKey(dateString: string) {
  const date = new Date(dateString);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(
    2,
    "0",
  )}`;
}

function formatRelativeDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";

  return formatDate(dateString);
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [page, setPage] = useState(1);
  const [platform, setPlatform] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ----------------------------------------
  // FETCH HISTORY
  // ----------------------------------------

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        platform,
      });

      const response = await fetch(`/api/history?${params.toString()}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error ?? "Failed to load history.");
      }

      setHistory(data.history ?? []);
      setPagination(data.pagination ?? null);
    } catch (error) {
      console.error(error);

      setError(error instanceof Error ? error.message : "Failed to load listening history.");
    } finally {
      setLoading(false);
    }
  }, [page, platform]);

  // ----------------------------------------
  // INITIAL / PAGINATION / FILTER LOAD
  // ----------------------------------------

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // ----------------------------------------
  // SEARCH
  // ----------------------------------------

  const filteredHistory = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return history;
    }

    return history.filter((item) => {
      return (
        item.song.title.toLowerCase().includes(keyword) ||
        item.song.artist.toLowerCase().includes(keyword) ||
        item.song.album?.toLowerCase().includes(keyword)
      );
    });
  }, [history, search]);

  // ----------------------------------------
  // GROUP BY DATE
  // ----------------------------------------

  const groupedHistory = useMemo(() => {
    const groups: {
      key: string;
      label: string;
      items: HistoryItem[];
    }[] = [];

    for (const item of filteredHistory) {
      const key = getDateKey(item.playedAt);

      let group = groups.find((item) => item.key === key);

      if (!group) {
        group = {
          key,
          label: formatRelativeDate(item.playedAt),
          items: [],
        };

        groups.push(group);
      }

      group.items.push(item);
    }

    return groups;
  }, [filteredHistory]);

  // ----------------------------------------
  // UI
  // ----------------------------------------

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      <Sidebar />

      <main className="ml-64 min-h-screen px-8 py-10">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <header className="mb-10">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Listening timeline</p>

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h1 className="text-4xl font-bold tracking-tight md:text-5xl">History</h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-500">
                  Every song you have played, ordered from newest to oldest.
                </p>
              </div>

              {pagination && <p className="text-sm text-zinc-600">{pagination.total.toLocaleString("en-US")} plays</p>}
            </div>
          </header>

          {/* Controls */}
          <section className="mb-8 flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search songs, artists, albums..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-11 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-zinc-600"
              />
            </div>

            <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
              {[
                {
                  value: "all",
                  label: "All",
                },
                {
                  value: "Spotify",
                  label: "Spotify",
                },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setPlatform(item.value);
                    setPage(1);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm transition ${
                    platform === item.value ? "bg-zinc-100 font-medium text-black" : "text-zinc-500 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          {/* Loading */}
          {loading && (
            <div className="flex min-h-[400px] items-center justify-center">
              <div className="text-center">
                <div className="mx-auto mb-5 h-8 w-8 animate-spin rounded-full border-2 border-zinc-800 border-t-zinc-300" />

                <p className="text-sm text-zinc-500">Loading listening history...</p>
              </div>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="rounded-2xl border border-red-900/40 bg-red-950/20 p-6">
              <p className="font-medium text-red-400">Failed to load history</p>

              <p className="mt-2 text-sm text-red-300/70">{error}</p>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && filteredHistory.length === 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-16 text-center">
              <Music2 className="mx-auto mb-5 h-10 w-10 text-zinc-700" />

              <h2 className="text-lg font-semibold">{search ? "No matching history" : "No listening history"}</h2>

              <p className="mt-2 text-sm text-zinc-500">
                {search ? "Try a different song, artist, or album." : "Your listening history will appear here."}
              </p>
            </div>
          )}

          {/* History */}
          {!loading && !error && filteredHistory.length > 0 && (
            <div className="space-y-10">
              {groupedHistory.map((group) => (
                <section key={group.key}>
                  <div className="mb-3 flex items-center gap-3">
                    <h2 className="text-sm font-semibold text-zinc-300">{group.label}</h2>

                    <div className="h-px flex-1 bg-zinc-900" />
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-zinc-900 bg-zinc-950/50">
                    {group.items.map((item, index) => (
                      <div
                        key={item.id}
                        className={`group flex items-center gap-4 px-5 py-4 transition hover:bg-zinc-900/70 ${
                          index !== group.items.length - 1 ? "border-b border-zinc-900" : ""
                        }`}
                      >
                        {/* Icon */}
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-zinc-600">
                          <Music2 className="h-4 w-4" />
                        </div>

                        {/* Song */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-medium text-white">{item.song.title}</p>

                            {item.skipped && <SkipForward className="h-3.5 w-3.5 shrink-0 text-zinc-600" />}
                          </div>

                          <p className="mt-1 truncate text-xs text-zinc-500">
                            {item.song.artist}
                            {item.song.album ? ` · ${item.song.album}` : ""}
                          </p>
                        </div>

                        {/* Source */}
                        <div className="hidden items-center gap-2 text-xs text-zinc-600 sm:flex">
                          <span>{item.platform}</span>

                          {item.shuffle && <span className="rounded-full bg-zinc-900 px-2 py-1">Shuffle</span>}
                        </div>

                        {/* Time */}
                        <div className="flex w-20 flex-col items-end gap-1">
                          <div className="flex items-center gap-1.5 text-sm text-zinc-400">
                            <Clock3 className="h-3.5 w-3.5 text-zinc-600" />

                            {formatTime(item.playedAt)}
                          </div>

                          <span className="text-xs text-zinc-600">{formatDuration(item.listenedMs)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-zinc-900 pt-6">
                  <p className="text-sm text-zinc-600">
                    Page {pagination.page.toLocaleString("en-US")} of {pagination.totalPages.toLocaleString("en-US")}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((value) => value - 1)}
                      className="flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2 text-sm text-zinc-400 transition hover:bg-zinc-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={!pagination.hasNextPage}
                      onClick={() => setPage((value) => value + 1)}
                      className="flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2 text-sm text-zinc-400 transition hover:bg-zinc-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
