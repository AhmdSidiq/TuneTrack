"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import { Clock3, Headphones, Music2, Trophy, Users, ChevronDown, ChevronUp, Disc3 } from "lucide-react";

type Song = {
  rank: number;
  id: number;
  title: string;
  artist: string;
  album: string | null;
  spotifyUri: string | null;
  playCount: number;
  listeningHours: number;
};

type Artist = {
  rank: number;
  id: number;
  name: string;
  playCount: number;
  listeningHours: number;
};

type Album = {
  rank: number;
  id: number;
  name: string;
  artist: string;
  spotifyUri: string | null;
  playCount: number;
  listeningHours: number;
};

type ArtworkMap = Record<string, string>;

export default function AllTimePage() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);

  const [showAllSongs, setShowAllSongs] = useState(false);
  const [showAllArtists, setShowAllArtists] = useState(false);
  const [showAllAlbums, setShowAllAlbums] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [artwork, setArtwork] = useState<ArtworkMap>({});

  // =========================================================
  // FETCH ALL-TIME DATA
  // =========================================================

  useEffect(() => {
    async function fetchAllTimeData() {
      try {
        setLoading(true);
        setError("");

        const [songsResponse, artistsResponse, albumsResponse] = await Promise.all([
          fetch("/api/all-time/top-songs", {
            cache: "no-store",
          }),
          fetch("/api/all-time/top-artists", {
            cache: "no-store",
          }),
          fetch("/api/all-time/top-albums", {
            cache: "no-store",
          }),
        ]);

        const [songsData, artistsData, albumsData] = await Promise.all([
          songsResponse.json(),
          artistsResponse.json(),
          albumsResponse.json(),
        ]);

        if (!songsResponse.ok || !songsData.success) {
          throw new Error(songsData.error ?? "Failed to load top songs");
        }

        if (!artistsResponse.ok || !artistsData.success) {
          throw new Error(artistsData.error ?? "Failed to load top artists");
        }

        if (!albumsResponse.ok || !albumsData.success) {
          throw new Error(albumsData.error ?? "Failed to load top albums");
        }

        setSongs((songsData.songs ?? []).slice(0, 100));

        setArtists((artistsData.artists ?? []).slice(0, 100));

        setAlbums((albumsData.albums ?? []).slice(0, 100));
      } catch (error) {
        console.error(error);

        setError(error instanceof Error ? error.message : "Failed to load All-Time data");
      } finally {
        setLoading(false);
      }
    }

    fetchAllTimeData();
  }, []);

  // =========================================================
  // FETCH SPOTIFY ARTWORK
  // =========================================================

  useEffect(() => {
    if (loading) return;

    async function fetchArtwork() {
      try {
        const spotifyUris = [
          ...songs.map((song) => song.spotifyUri),
          ...albums.map((album) => album.spotifyUri),
        ].filter((uri): uri is string => Boolean(uri));

        const uniqueUris = [...new Set(spotifyUris)];

        if (uniqueUris.length === 0) {
          return;
        }

        const response = await fetch("/api/spotify/artwork", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            spotifyUris: uniqueUris,
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          console.error("Failed to load artwork:", data.error);

          return;
        }

        setArtwork(data.artwork ?? {});
      } catch (error) {
        console.error("Failed to fetch artwork:", error);
      }
    }

    fetchArtwork();
  }, [loading, songs, albums]);

  const topSong = songs[0];

  const topArtists = artists.slice(0, 3);

  const totalPlays = songs.reduce((total, song) => total + song.playCount, 0);

  const totalListeningHours = songs.reduce((total, song) => total + song.listeningHours, 0);

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      <Sidebar />

      <main className="ml-64 min-h-screen px-8 py-10">
        <div className="mx-auto max-w-7xl">
          {/* ================================================= */}
          {/* HEADER */}
          {/* ================================================= */}

          <header className="mb-10">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
              Your complete listening history
            </p>

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h1 className="text-4xl font-bold tracking-tight md:text-5xl">All Time</h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-500">
                  A complete look at the music you have played the most throughout your listening history.
                </p>
              </div>

              {!loading && !error && songs.length > 0 && <div className="text-sm text-zinc-600">Top 100</div>}
            </div>
          </header>

          {/* ================================================= */}
          {/* LOADING */}
          {/* ================================================= */}

          {loading && (
            <div className="flex min-h-[500px] items-center justify-center">
              <div className="text-center">
                <div className="mx-auto mb-5 h-8 w-8 animate-spin rounded-full border-2 border-zinc-800 border-t-zinc-300" />

                <p className="text-sm text-zinc-500">Analyzing your listening history...</p>
              </div>
            </div>
          )}

          {/* ================================================= */}
          {/* ERROR */}
          {/* ================================================= */}

          {!loading && error && (
            <div className="rounded-3xl border border-red-900/40 bg-red-950/20 p-8">
              <h2 className="font-semibold text-red-400">Failed to load All-Time data</h2>

              <p className="mt-2 text-sm text-red-300/70">{error}</p>
            </div>
          )}

          {/* ================================================= */}
          {/* EMPTY */}
          {/* ================================================= */}

          {!loading && !error && songs.length === 0 && artists.length === 0 && albums.length === 0 && (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/50 p-16 text-center">
              <Music2 className="mx-auto mb-5 h-10 w-10 text-zinc-700" />

              <h2 className="text-lg font-semibold">No listening history yet</h2>

              <p className="mt-2 text-sm text-zinc-500">Import your Spotify Extended Streaming History first.</p>
            </div>
          )}

          {/* ================================================= */}
          {/* CONTENT */}
          {/* ================================================= */}

          {!loading && !error && songs.length > 0 && (
            <div className="space-y-14">
              {/* ================================================= */}
              {/* SUMMARY */}
              {/* ================================================= */}

              <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <SummaryCard
                  label="Total Plays"
                  value={totalPlays.toLocaleString()}
                  icon={<Headphones className="h-4 w-4" />}
                />

                <SummaryCard
                  label="Listening"
                  value={`${totalListeningHours.toLocaleString()}h`}
                  icon={<Clock3 className="h-4 w-4" />}
                />

                <SummaryCard
                  label="Songs"
                  value={songs.length.toLocaleString()}
                  icon={<Music2 className="h-4 w-4" />}
                />

                <SummaryCard
                  label="Artists"
                  value={artists.length.toLocaleString()}
                  icon={<Users className="h-4 w-4" />}
                />
              </section>

              {/* ================================================= */}
              {/* #1 SONG */}
              {/* ================================================= */}

              {topSong && (
                <section className="relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-zinc-900">
                  {/* Artwork background */}
                  {topSong.spotifyUri && artwork[topSong.spotifyUri] && (
                    <>
                      <div
                        className="absolute -inset-20 scale-110 bg-cover bg-center opacity-40 blur-3xl"
                        style={{
                          backgroundImage: `url("${artwork[topSong.spotifyUri]}")`,
                        }}
                      />

                      <div className="absolute inset-0 bg-black/65" />

                      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/70" />

                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-zinc-950/90" />
                    </>
                  )}

                  {/* Fallback background */}
                  {(!topSong.spotifyUri || !artwork[topSong.spotifyUri]) && (
                    <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-900 to-[#111113]" />
                  )}

                  <div className="relative p-8 md:p-10">
                    <div className="mb-10 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-300">
                      <Trophy className="h-4 w-4" />
                      All-Time #1 Song
                    </div>

                    <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
                      {/* Song information */}
                      <div className="min-w-0">
                        <div className="mb-4 text-7xl font-black tracking-[-0.08em] text-white/10 md:text-8xl">#1</div>

                        <h2 className="max-w-4xl text-4xl font-bold tracking-tight text-white md:text-6xl">
                          {topSong.title}
                        </h2>

                        <p className="mt-4 text-lg text-zinc-300 md:text-xl">{topSong.artist}</p>

                        {topSong.album && <p className="mt-2 text-sm text-zinc-400">{topSong.album}</p>}
                      </div>

                      {/* Stats */}
                      <div className="grid shrink-0 grid-cols-2 gap-3 lg:w-[320px]">
                        <HeroStat label="Plays" value={topSong.playCount.toLocaleString()} />

                        <HeroStat label="Listening" value={`${topSong.listeningHours}h`} />
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* ================================================= */}
              {/* SONGS */}
              {/* ================================================= */}

              <section>
                <SectionHeader
                  eyebrow="Songs"
                  title="Most Played Songs"
                  description="The songs you have played the most."
                  count={songs.length}
                />

                <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/30">
                  {(showAllSongs ? songs : songs.slice(0, 10)).map((song) => (
                    <SongRow key={song.id} song={song} artwork={artwork} />
                  ))}
                </div>

                {songs.length > 10 && (
                  <ExpandButton expanded={showAllSongs} onClick={() => setShowAllSongs(!showAllSongs)} label="songs" />
                )}
              </section>

              {/* ================================================= */}
              {/* ARTISTS */}
              {/* ================================================= */}

              {artists.length > 0 && (
                <section>
                  <SectionHeader
                    eyebrow="Artists"
                    title="Most Played Artists"
                    description="The artists who dominate your listening history."
                    count={artists.length}
                  />

                  {/* Top 3 */}
                  <div className="grid gap-3 md:grid-cols-3">
                    {topArtists.map((artist) => (
                      <ArtistCard key={artist.id} artist={artist} />
                    ))}
                  </div>

                  {/* Remaining artists */}
                  {artists.length > 3 && (
                    <div className="mt-3 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/30">
                      {(showAllArtists ? artists.slice(3) : artists.slice(3, 10)).map((artist) => (
                        <ArtistRow key={artist.id} artist={artist} />
                      ))}
                    </div>
                  )}

                  {artists.length > 10 && (
                    <ExpandButton
                      expanded={showAllArtists}
                      onClick={() => setShowAllArtists(!showAllArtists)}
                      label="artists"
                    />
                  )}
                </section>
              )}

              {/* ================================================= */}
              {/* ALBUMS */}
              {/* ================================================= */}

              {albums.length > 0 && (
                <section>
                  <SectionHeader
                    eyebrow="Albums"
                    title="Most Played Albums"
                    description="Albums ranked by total plays across all their songs."
                    count={albums.length}
                  />

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(showAllAlbums ? albums : albums.slice(0, 8)).map((album) => (
                      <AlbumCard key={album.id} album={album} artwork={artwork} />
                    ))}
                  </div>

                  {albums.length > 8 && (
                    <ExpandButton
                      expanded={showAllAlbums}
                      onClick={() => setShowAllAlbums(!showAllAlbums)}
                      label="albums"
                    />
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/* ========================================================= */
/* SUMMARY CARD */
/* ========================================================= */

function SummaryCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="mb-4 flex items-center gap-2 text-zinc-600">
        {icon}

        <span className="text-[11px] font-semibold uppercase tracking-wider">{label}</span>
      </div>

      <p className="text-2xl font-bold tracking-tight text-zinc-100">{value}</p>
    </div>
  );
}

/* ========================================================= */
/* HERO STAT */
/* ========================================================= */

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-black/20 p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">{label}</p>

      <p className="mt-3 text-2xl font-bold text-zinc-100">{value}</p>
    </div>
  );
}

/* ========================================================= */
/* SECTION HEADER */
/* ========================================================= */

function SectionHeader({
  eyebrow,
  title,
  description,
  count,
}: {
  eyebrow: string;
  title: string;
  description: string;
  count: number;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-600">{eyebrow}</p>

        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>

        <p className="mt-1 text-sm text-zinc-600">{description}</p>
      </div>

      <span className="shrink-0 text-xs text-zinc-700">{count} total</span>
    </div>
  );
}

/* ========================================================= */
/* SONG ROW */
/* ========================================================= */

function SongRow({ song, artwork }: { song: Song; artwork: ArtworkMap }) {
  const image = song.spotifyUri ? artwork[song.spotifyUri] : undefined;

  return (
    <div className="group grid grid-cols-[44px_minmax(0,1fr)_100px] items-center gap-3 border-b border-zinc-800/70 px-5 py-4 transition hover:bg-zinc-800/30 last:border-b-0 md:grid-cols-[56px_48px_minmax(0,1fr)_120px_120px]">
      {/* Rank */}
      <div>
        <span
          className={`text-sm font-semibold ${
            song.rank === 1 ? "text-white" : song.rank <= 3 ? "text-zinc-300" : "text-zinc-700"
          }`}
        >
          {String(song.rank).padStart(2, "0")}
        </span>
      </div>

      {/* Artwork */}
      <div className="hidden h-10 w-10 overflow-hidden rounded-lg bg-zinc-800 md:block">
        {image ? (
          <img
            src={image}
            alt={song.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Music2 className="h-4 w-4 text-zinc-600" />
          </div>
        )}
      </div>

      {/* Song */}
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-zinc-200 group-hover:text-white">{song.title}</p>

        <p className="mt-1 truncate text-xs text-zinc-600">
          {song.artist}

          {song.album && (
            <>
              <span className="mx-2 text-zinc-800">•</span>

              {song.album}
            </>
          )}
        </p>
      </div>

      {/* Plays */}
      <div className="hidden text-right md:block">
        <p className="text-sm font-medium text-zinc-400">{song.playCount.toLocaleString()}</p>

        <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-700">plays</p>
      </div>

      {/* Listening */}
      <div className="text-right">
        <p className="text-sm font-medium text-zinc-400">{song.listeningHours}h</p>

        <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-700">listened</p>
      </div>
    </div>
  );
}

/* ========================================================= */
/* ARTIST CARD */
/* ========================================================= */

function ArtistCard({ artist }: { artist: Artist }) {
  return (
    <div className="group relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/50 p-6 transition duration-300 hover:-translate-y-0.5 hover:bg-zinc-900">
      <div className="absolute right-5 top-4 text-5xl font-black tracking-[-0.08em] text-zinc-900">#{artist.rank}</div>

      <div className="relative">
        <div className="mb-8 flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-sm font-bold text-zinc-400">
          {artist.rank}
        </div>

        <p className="truncate text-xl font-semibold text-zinc-100">{artist.name}</p>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <p className="text-2xl font-bold">{artist.playCount.toLocaleString()}</p>

            <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-600">plays</p>
          </div>

          <div className="text-right">
            <p className="text-sm font-medium text-zinc-500">{artist.listeningHours}h</p>

            <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-700">listening</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================= */
/* ARTIST ROW */
/* ========================================================= */

function ArtistRow({ artist }: { artist: Artist }) {
  return (
    <div className="grid grid-cols-[50px_minmax(0,1fr)_100px_100px] items-center border-b border-zinc-800/70 px-5 py-4 transition hover:bg-zinc-800/30 last:border-b-0">
      <span className={`text-sm font-semibold ${artist.rank <= 3 ? "text-zinc-300" : "text-zinc-700"}`}>
        {String(artist.rank).padStart(2, "0")}
      </span>

      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-zinc-300">{artist.name}</p>
      </div>

      <div className="text-right">
        <p className="text-sm text-zinc-400">{artist.playCount.toLocaleString()}</p>

        <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-700">plays</p>
      </div>

      <div className="text-right">
        <p className="text-sm text-zinc-500">{artist.listeningHours}h</p>

        <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-700">listened</p>
      </div>
    </div>
  );
}

/* ========================================================= */
/* ALBUM CARD */
/* ========================================================= */

function AlbumCard({ album, artwork }: { album: Album; artwork: ArtworkMap }) {
  const image = album.spotifyUri ? artwork[album.spotifyUri] : undefined;

  return (
    <div className="group overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/40 transition duration-300 hover:-translate-y-1 hover:bg-zinc-900">
      {/* Artwork */}
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-zinc-800 via-zinc-900 to-black">
        {image ? (
          <img
            src={image}
            alt={album.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Disc3 className="h-16 w-16 text-zinc-800 transition duration-500 group-hover:scale-110 group-hover:text-zinc-700" />
          </div>
        )}

        {/* Dark gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

        {/* Rank */}
        <div className="absolute left-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/50 text-xs font-semibold text-zinc-200 backdrop-blur">
          {album.rank}
        </div>
      </div>

      {/* Info */}
      <div className="p-5">
        <p className="truncate font-semibold text-zinc-100">{album.name}</p>

        <p className="mt-1 truncate text-sm text-zinc-600">{album.artist}</p>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <p className="text-sm font-semibold text-zinc-300">{album.playCount.toLocaleString()}</p>

            <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-700">plays</p>
          </div>

          <div className="text-right">
            <p className="text-xs text-zinc-600">{album.listeningHours}h</p>

            <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-700">listened</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================= */
/* EXPAND BUTTON */
/* ========================================================= */

function ExpandButton({ expanded, onClick, label }: { expanded: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className="mx-auto mt-5 flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/40 px-5 py-2.5 text-xs font-medium text-zinc-500 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-300"
    >
      {expanded ? (
        <>
          Show less
          <ChevronUp className="h-3.5 w-3.5" />
        </>
      ) : (
        <>
          Show all {label}
          <ChevronDown className="h-3.5 w-3.5" />
        </>
      )}
    </button>
  );
}
