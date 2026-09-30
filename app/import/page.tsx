"use client";

import { useState } from "react";

import Sidebar from "@/components/Sidebar";

const BATCH_SIZE = 100;

type SpotifyRecord = {
  ts?: string;
  platform?: string;
  ms_played?: number;
  master_metadata_track_name?: string | null;
  master_metadata_album_artist_name?: string | null;
  master_metadata_album_album_name?: string | null;
  spotify_track_uri?: string | null;
  spotify_episode_uri?: string | null;
  audiobook_uri?: string | null;
  skipped?: boolean | null;
  shuffle?: boolean | null;
};

type FileInfo = {
  file: File;
  recordCount: number;
  musicRecords: number;
  podcastRecords: number;
  audiobookRecords: number;
  uniqueSongs: number;
  uniqueArtists: number;
  uniqueAlbums: number;
  earliestDate: string | null;
  latestDate: string | null;
};

type ImportResult = {
  files: number;
  batches: number;
  records: number;
  musicRecords: number;
  artists: number;
  albums: number;
  songs: number;
  history: number;
};

export default function ImportPage() {
  const [files, setFiles] = useState<FileInfo[]>([]);

  const [analyzing, setAnalyzing] = useState(false);

  const [importing, setImporting] = useState(false);

  const [progress, setProgress] = useState(0);

  const [currentFile, setCurrentFile] = useState<string | null>(null);

  const [currentBatch, setCurrentBatch] = useState(0);

  const [totalBatches, setTotalBatches] = useState(0);

  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const [error, setError] = useState<string | null>(null);

  const [dragging, setDragging] = useState(false);

  /*
   * ==================================================
   * FILE SELECTION
   * ==================================================
   */

  const addFiles = (selectedFiles: FileList | File[]) => {
    const jsonFiles = Array.from(selectedFiles).filter((file) => file.name.toLowerCase().endsWith(".json"));

    if (jsonFiles.length === 0) {
      setError("Please select Spotify JSON files.");

      return;
    }

    setError(null);
    setImportResult(null);

    /*
     * Prevent duplicate files.
     */

    setFiles((previousFiles) => {
      const existingNames = new Set(previousFiles.map((item) => item.file.name));

      const newFiles = jsonFiles.filter((file) => !existingNames.has(file.name));

      return [
        ...previousFiles,
        ...newFiles.map((file) => ({
          file,
          recordCount: 0,
          musicRecords: 0,
          podcastRecords: 0,
          audiobookRecords: 0,
          uniqueSongs: 0,
          uniqueArtists: 0,
          uniqueAlbums: 0,
          earliestDate: null,
          latestDate: null,
        })),
      ];
    });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) {
      return;
    }

    addFiles(event.target.files);

    /*
     * Allow selecting the same file again later.
     */

    event.target.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    setDragging(false);

    if (importing) return;

    addFiles(event.dataTransfer.files);
  };

  const removeFile = (fileName: string) => {
    if (importing) return;

    setFiles((previousFiles) => previousFiles.filter((item) => item.file.name !== fileName));
  };

  const clearFiles = () => {
    if (importing) return;

    setFiles([]);
    setImportResult(null);
    setProgress(0);
    setCurrentFile(null);
    setError(null);
  };

  /*
   * ==================================================
   * ANALYZE ONE JSON FILE
   * ==================================================
   */

  const analyzeFile = async (file: File): Promise<FileInfo> => {
    const content = await file.text();

    let records: unknown;

    try {
      records = JSON.parse(content);
    } catch {
      throw new Error(`${file.name} is not valid JSON.`);
    }

    if (!Array.isArray(records)) {
      throw new Error(`${file.name} does not contain a JSON array.`);
    }

    let musicRecords = 0;
    let podcastRecords = 0;
    let audiobookRecords = 0;

    const songs = new Set<string>();
    const artists = new Set<string>();
    const albums = new Set<string>();

    let earliestDate: string | null = null;

    let latestDate: string | null = null;

    for (const item of records) {
      const record = item as SpotifyRecord;

      if (record.spotify_track_uri) {
        musicRecords++;

        if (record.master_metadata_track_name) {
          songs.add(record.master_metadata_track_name);
        }

        if (record.master_metadata_album_artist_name) {
          artists.add(record.master_metadata_album_artist_name);
        }

        if (record.master_metadata_album_album_name) {
          albums.add(record.master_metadata_album_album_name);
        }
      } else if (record.spotify_episode_uri) {
        podcastRecords++;
      } else if (record.audiobook_uri) {
        audiobookRecords++;
      }

      if (record.ts) {
        const date = new Date(record.ts);

        if (!isNaN(date.getTime())) {
          if (!earliestDate || date < new Date(earliestDate)) {
            earliestDate = record.ts;
          }

          if (!latestDate || date > new Date(latestDate)) {
            latestDate = record.ts;
          }
        }
      }
    }

    return {
      file,
      recordCount: records.length,
      musicRecords,
      podcastRecords,
      audiobookRecords,
      uniqueSongs: songs.size,
      uniqueArtists: artists.size,
      uniqueAlbums: albums.size,
      earliestDate,
      latestDate,
    };
  };

  /*
   * ==================================================
   * ANALYZE ALL SELECTED FILES
   * ==================================================
   */

  const handleAnalyze = async () => {
    if (files.length === 0 || analyzing || importing) {
      return;
    }

    setAnalyzing(true);
    setError(null);
    setImportResult(null);

    try {
      const analyzedFiles: FileInfo[] = [];

      for (let index = 0; index < files.length; index++) {
        const item = files[index];

        setCurrentFile(item.file.name);

        const analyzed = await analyzeFile(item.file);

        analyzedFiles.push(analyzed);
      }

      setFiles(analyzedFiles);
      setCurrentFile(null);
    } catch (error) {
      console.error("Failed to analyze JSON files:", error);

      setError(error instanceof Error ? error.message : "Failed to analyze JSON files.");
    } finally {
      setAnalyzing(false);
    }
  };

  /*
   * ==================================================
   * IMPORT
   * ==================================================
   */

  const handleImport = async () => {
    if (files.length === 0 || importing) {
      return;
    }

    setImporting(true);
    setImportResult(null);
    setProgress(0);
    setCurrentFile(null);
    setCurrentBatch(0);
    setTotalBatches(0);
    setError(null);

    try {
      /*
       * First calculate total batches.
       */

      let calculatedTotalBatches = 0;

      for (const fileInfo of files) {
        if (fileInfo.musicRecords === 0) {
          continue;
        }

        calculatedTotalBatches += Math.ceil(fileInfo.musicRecords / BATCH_SIZE);
      }

      setTotalBatches(calculatedTotalBatches);

      let completedBatches = 0;

      let totalReceived = 0;
      let totalMusicRecords = 0;
      let totalArtists = 0;
      let totalAlbums = 0;
      let totalSongs = 0;
      let totalHistory = 0;

      /*
       * ==================================================
       * PROCESS FILES ONE BY ONE
       * ==================================================
       */

      for (let fileIndex = 0; fileIndex < files.length; fileIndex++) {
        const fileInfo = files[fileIndex];

        setCurrentFile(fileInfo.file.name);

        /*
         * Read ONLY this JSON file.
         */

        const content = await fileInfo.file.text();

        let records: unknown;

        try {
          records = JSON.parse(content);
        } catch {
          throw new Error(`${fileInfo.file.name} is not valid JSON.`);
        }

        if (!Array.isArray(records)) {
          throw new Error(`${fileInfo.file.name} does not contain a JSON array.`);
        }

        /*
         * Filter music records.
         */

        const musicRecords = (records as SpotifyRecord[]).filter(
          (record) =>
            record.spotify_track_uri && record.master_metadata_track_name && record.master_metadata_album_artist_name,
        );

        const fileBatchCount = Math.ceil(musicRecords.length / BATCH_SIZE);

        /*
         * ==================================================
         * PROCESS BATCHES
         * ==================================================
         */

        for (let batchIndex = 0; batchIndex < fileBatchCount; batchIndex++) {
          const start = batchIndex * BATCH_SIZE;

          const end = Math.min(start + BATCH_SIZE, musicRecords.length);

          const batch = musicRecords.slice(start, end);

          setCurrentBatch(batchIndex + 1);

          /*
           * Send only 500 records
           * to the API.
           */

          const response = await fetch("/api/import/spotify", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              records: batch,
            }),
          });

          const responseText = await response.text();

          let data: any = null;

          try {
            data = JSON.parse(responseText);
          } catch {
            data = null;
          }

          if (!response.ok) {
            console.error("IMPORT API ERROR");
            console.error("Status:", response.status);
            console.error("Response:", responseText);

            throw new Error(data?.error ?? `HTTP ${response.status}: ${responseText.slice(0, 500)}`);
          }

          /*
           * Accumulate result.
           */

          totalReceived += data.received ?? 0;

          totalMusicRecords += data.musicRecords ?? 0;

          totalArtists += data.artists ?? 0;

          totalAlbums += data.albums ?? 0;

          totalSongs += data.songs ?? 0;

          totalHistory += data.history ?? 0;

          completedBatches++;

          /*
           * Global progress.
           */

          const percentage =
            calculatedTotalBatches > 0 ? Math.round((completedBatches / calculatedTotalBatches) * 100) : 0;

          setProgress(percentage);
        }
      }

      setProgress(100);

      setImportResult({
        files: files.length,
        batches: completedBatches,
        records: totalReceived,
        musicRecords: totalMusicRecords,
        artists: totalArtists,
        albums: totalAlbums,
        songs: totalSongs,
        history: totalHistory,
      });

      setCurrentFile(null);
      setCurrentBatch(0);
    } catch (error) {
      console.error("Spotify import failed:", error);

      setError(error instanceof Error ? error.message : "Spotify import failed.");
    } finally {
      setImporting(false);
    }
  };

  /*
   * ==================================================
   * TOTALS
   * ==================================================
   */

  const totalRecords = files.reduce((sum, file) => sum + file.recordCount, 0);

  const totalMusicRecords = files.reduce((sum, file) => sum + file.musicRecords, 0);

  const totalPodcastRecords = files.reduce((sum, file) => sum + file.podcastRecords, 0);

  const totalAudiobookRecords = files.reduce((sum, file) => sum + file.audiobookRecords, 0);

  /*
   * ==================================================
   * UI
   * ==================================================
   */

  return (
    <div className="flex min-h-screen bg-black">
      <Sidebar />

      <main className="flex-1 p-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white">Import Spotify History</h1>

            <p className="mt-2 text-zinc-400">
              Import your Spotify Extended Streaming History JSON files into TuneTrack.
            </p>
          </div>

          {/* ==================================================
              DROP ZONE
          ================================================== */}

          <div className="rounded-2xl bg-zinc-900 p-8">
            <div
              onDragOver={(event) => {
                event.preventDefault();

                if (!importing) {
                  setDragging(true);
                }
              }}
              onDragLeave={() => {
                setDragging(false);
              }}
              onDrop={handleDrop}
              className={`flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed px-6 text-center transition ${
                dragging ? "border-green-500 bg-green-500/10" : "border-zinc-700"
              }`}
            >
              <div className="mb-4 text-4xl">↑</div>

              <h2 className="text-lg font-semibold text-white">Drag & drop Spotify JSON files</h2>

              <p className="mt-2 max-w-md text-sm text-zinc-500">
                Add your Spotify Extended Streaming History files year by year.
              </p>

              <p className="mt-1 text-xs text-zinc-600">Example: 2023 → 2024 → 2025 → 2026</p>

              <label className="mt-6 cursor-pointer rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200">
                Choose JSON Files
                <input
                  type="file"
                  accept=".json,application/json"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={importing}
                />
              </label>

              <p className="mt-3 text-xs text-zinc-600">JSON files only</p>
            </div>
          </div>

          {/* ==================================================
              SELECTED FILES
          ================================================== */}

          {files.length > 0 && (
            <div className="mt-6 rounded-2xl bg-zinc-900 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-white">Selected Files</h2>

                  <p className="mt-1 text-sm text-zinc-500">
                    {files.length} JSON {files.length === 1 ? "file" : "files"} selected
                  </p>
                </div>

                {!importing && (
                  <button
                    type="button"
                    onClick={clearFiles}
                    className="text-sm text-zinc-500 transition hover:text-white"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="mt-5 space-y-3">
                {files.map((item) => (
                  <div key={item.file.name} className="rounded-xl bg-zinc-800 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-white">{item.file.name}</p>

                        <p className="mt-1 text-xs text-zinc-500">{(item.file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>

                      {!importing && (
                        <button
                          type="button"
                          onClick={() => removeFile(item.file.name)}
                          className="shrink-0 text-xs text-zinc-500 hover:text-red-400"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    {item.recordCount > 0 && (
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <MiniStat label="Records" value={item.recordCount} />

                        <MiniStat label="Music" value={item.musicRecords} />

                        <MiniStat label="Podcast" value={item.podcastRecords} />

                        <MiniStat label="Audiobook" value={item.audiobookRecords} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* ==================================================
                  ANALYZE
              ================================================== */}

              {!files.some((file) => file.recordCount > 0) && (
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={analyzing || importing}
                  className="mt-6 w-full rounded-full bg-green-500 px-6 py-3 text-sm font-semibold text-black transition hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {analyzing ? `Analyzing ${currentFile ?? ""}...` : "Analyze Files"}
                </button>
              )}

              {/* ==================================================
                  SUMMARY
              ================================================== */}

              {files.some((file) => file.recordCount > 0) && (
                <>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Stat label="Files" value={files.length} />

                    <Stat label="Total Records" value={totalRecords} />

                    <Stat label="Music Records" value={totalMusicRecords} />

                    <Stat label="Podcast" value={totalPodcastRecords} />

                    <Stat label="Audiobook" value={totalAudiobookRecords} />
                  </div>

                  {/* ==================================================
                      IMPORT BUTTON
                  ================================================== */}

                  <button
                    type="button"
                    onClick={handleImport}
                    disabled={importing}
                    className="mt-6 w-full rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {importing ? `Importing... ${progress}%` : "Import to TuneTrack"}
                  </button>

                  {/* ==================================================
                      PROGRESS
                  ================================================== */}

                  {importing && (
                    <div className="mt-5">
                      <div className="mb-2 flex justify-between gap-4 text-xs">
                        <span className="truncate text-zinc-500">{currentFile ?? "Preparing import..."}</span>

                        <span className="shrink-0 text-white">{progress}%</span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className="h-full rounded-full bg-green-500 transition-all duration-300"
                          style={{
                            width: `${progress}%`,
                          }}
                        />
                      </div>

                      <p className="mt-2 text-xs text-zinc-600">
                        Batch {currentBatch} of {totalBatches}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ==================================================
              ERROR
          ================================================== */}

          {error && (
            <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-5">
              <p className="text-sm font-medium text-red-400">{error}</p>
            </div>
          )}

          {/* ==================================================
              IMPORT RESULT
          ================================================== */}

          {importResult && (
            <div className="mt-6 rounded-2xl bg-zinc-900 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500 text-black">✓</span>

                <div>
                  <h2 className="text-xl font-semibold text-white">Import Complete</h2>

                  <p className="text-sm text-zinc-500">Your Spotify history has been imported into TuneTrack.</p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Files" value={importResult.files} />

                <Stat label="Batches" value={importResult.batches} />

                <Stat label="Music Records" value={importResult.musicRecords} />

                <Stat label="History Events" value={importResult.history} />

                <Stat label="Artists" value={importResult.artists} />

                <Stat label="Albums" value={importResult.albums} />

                <Stat label="Songs" value={importResult.songs} />

                <Stat label="Records Received" value={importResult.records} />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/*
 * ==================================================
 * SMALL STAT
 * ==================================================
 */

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-zinc-900 p-2">
      <p className="text-[10px] uppercase tracking-wide text-zinc-600">{label}</p>

      <p className="mt-1 text-sm font-medium text-zinc-300">{value.toLocaleString()}</p>
    </div>
  );
}

/*
 * ==================================================
 * STAT
 * ==================================================
 */

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-zinc-800 p-4">
      <p className="text-sm text-zinc-500">{label}</p>

      <p className="mt-1 text-xl font-semibold text-white">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
    </div>
  );
}
