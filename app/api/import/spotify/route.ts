import { NextRequest, NextResponse } from "next/server";

import { supabase } from "@/lib/supabase";

type SpotifyRecord = {
  ts?: string;
  platform?: string;
  ms_played?: number;
  master_metadata_track_name?: string | null;
  master_metadata_album_artist_name?: string | null;
  master_metadata_album_album_name?: string | null;
  spotify_track_uri?: string | null;
  skipped?: boolean | null;
  shuffle?: boolean | null;
};

type ArtistRow = {
  id: number;
  name: string;
};

type AlbumRow = {
  id: number;
  name: string;
  artist_id: number | null;
};

type SongRow = {
  id: number;
  spotify_uri: string;
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const records = body.records as SpotifyRecord[];

    if (!Array.isArray(records)) {
      return NextResponse.json(
        {
          success: false,
          error: "records must be an array",
        },
        { status: 400 },
      );
    }

    if (records.length === 0) {
      return NextResponse.json({
        success: true,
        received: 0,
        musicRecords: 0,
        artists: 0,
        albums: 0,
        songs: 0,
        history: 0,
      });
    }

    /*
     * ==================================================
     * 1. FILTER MUSIC RECORDS
     * ==================================================
     */

    const musicRecords = records.filter(
      (record) =>
        Boolean(record.spotify_track_uri) &&
        Boolean(record.master_metadata_track_name) &&
        Boolean(record.master_metadata_album_artist_name),
    );

    if (musicRecords.length === 0) {
      return NextResponse.json({
        success: true,
        received: records.length,
        musicRecords: 0,
        artists: 0,
        albums: 0,
        songs: 0,
        history: 0,
        message: "No music records found in this batch.",
      });
    }

    /*
     * ==================================================
     * 2. ARTISTS
     * ==================================================
     */

    const artistNames = Array.from(
      new Set(
        musicRecords
          .map((record) => record.master_metadata_album_artist_name)
          .filter((name): name is string => Boolean(name)),
      ),
    );

    if (artistNames.length > 0) {
      const { error: artistUpsertError } = await supabase.from("artists").upsert(
        artistNames.map((name) => ({
          name,
        })),
        {
          onConflict: "name",
          ignoreDuplicates: true,
        },
      );

      if (artistUpsertError) {
        throw new Error(`Artist import failed: ${artistUpsertError.message}`);
      }
    }

    /*
     * Fetch only artists required by this batch.
     */

    const { data: artistRows, error: artistFetchError } = await supabase
      .from("artists")
      .select("id, name")
      .in("name", artistNames);

    if (artistFetchError) {
      throw new Error(`Failed to fetch artists: ${artistFetchError.message}`);
    }

    const artistMap = new Map<string, number>();

    (artistRows as ArtistRow[] | null)?.forEach((artist) => {
      artistMap.set(artist.name, artist.id);
    });

    /*
     * ==================================================
     * 3. ALBUMS
     * ==================================================
     */

    const albumMapInput = new Map<
      string,
      {
        name: string;
        artist_id: number | null;
      }
    >();

    for (const record of musicRecords) {
      const albumName = record.master_metadata_album_album_name;

      const artistName = record.master_metadata_album_artist_name;

      if (!albumName || !artistName) {
        continue;
      }

      const artistId = artistMap.get(artistName) ?? null;

      const key = `${albumName}|${artistId}`;

      albumMapInput.set(key, {
        name: albumName,
        artist_id: artistId,
      });
    }

    const albums = Array.from(albumMapInput.values());

    if (albums.length > 0) {
      const { error: albumUpsertError } = await supabase.from("albums").upsert(albums, {
        onConflict: "name,artist_id",
        ignoreDuplicates: true,
      });

      if (albumUpsertError) {
        throw new Error(`Album import failed: ${albumUpsertError.message}`);
      }
    }

    /*
     * Fetch albums needed by this batch.
     *
     * We filter by album names instead of requesting
     * every album in the database.
     */

    const albumNames = Array.from(new Set(albums.map((album) => album.name)));

    const { data: albumRows, error: albumFetchError } = await supabase
      .from("albums")
      .select("id, name, artist_id")
      .in("name", albumNames);

    if (albumFetchError) {
      throw new Error(`Failed to fetch albums: ${albumFetchError.message}`);
    }

    const albumMap = new Map<string, number>();

    (albumRows as AlbumRow[] | null)?.forEach((album) => {
      const key = `${album.name}|${album.artist_id}`;

      albumMap.set(key, album.id);
    });

    /*
     * ==================================================
     * 4. SONGS
     * ==================================================
     */

    /*
     * Build unique songs.
     *
     * Spotify URI is our unique identifier.
     */

    const songMapInput = new Map<
      string,
      {
        title: string;
        artist_id: number | null;
        album_id: number | null;
        spotify_uri: string;
      }
    >();

    for (const record of musicRecords) {
      const spotifyUri = record.spotify_track_uri;

      const title = record.master_metadata_track_name;

      const artistName = record.master_metadata_album_artist_name;

      if (!spotifyUri || !title || !artistName) {
        continue;
      }

      const artistId = artistMap.get(artistName) ?? null;

      const albumName = record.master_metadata_album_album_name;

      const albumId = albumName ? (albumMap.get(`${albumName}|${artistId}`) ?? null) : null;

      songMapInput.set(spotifyUri, {
        title,
        artist_id: artistId,
        album_id: albumId,
        spotify_uri: spotifyUri,
      });
    }

    const uniqueSongs = Array.from(songMapInput.values());

    /*
     * Upsert songs.
     */

    if (uniqueSongs.length > 0) {
      const { error: songUpsertError } = await supabase.from("songs").upsert(uniqueSongs, {
        onConflict: "spotify_uri",
        ignoreDuplicates: false,
      });

      if (songUpsertError) {
        throw new Error(`Song import failed: ${songUpsertError.message}`);
      }
    }

    /*
     * Fetch song IDs.
     *
     * This request is limited to the songs in
     * the current 500-record batch.
     */

    const spotifyUris = uniqueSongs.map((song) => song.spotify_uri);

    let songRows: SongRow[] = [];

    if (spotifyUris.length > 0) {
      const { data, error: songFetchError } = await supabase
        .from("songs")
        .select("id, spotify_uri")
        .in("spotify_uri", spotifyUris);

      if (songFetchError) {
        throw new Error(`Failed to fetch songs: ${songFetchError.message}`);
      }

      songRows = (data as SongRow[] | null) ?? [];
    }

    const songMap = new Map<string, number>();

    songRows.forEach((song) => {
      songMap.set(song.spotify_uri, song.id);
    });

    /*
     * ==================================================
     * 5. LISTENING HISTORY
     * ==================================================
     */

    const historyRecords = musicRecords
      .map((record) => {
        const spotifyUri = record.spotify_track_uri;

        if (!spotifyUri || !record.ts) {
          return null;
        }

        const songId = songMap.get(spotifyUri);

        if (!songId) {
          return null;
        }

        /*
         * import_key prevents duplicate history
         * records when the same ZIP is imported again.
         */

        const importKey = [record.ts, spotifyUri, record.ms_played ?? 0].join("|");

        return {
          song_id: songId,
          played_at: record.ts,
          ms_played: record.ms_played ?? 0,
          platform: record.platform ?? null,
          skipped: record.skipped ?? false,
          shuffle: record.shuffle ?? false,
          import_key: importKey,
        };
      })
      .filter(
        (
          record,
        ): record is {
          song_id: number;
          played_at: string;
          ms_played: number;
          platform: string | null;
          skipped: boolean;
          shuffle: boolean;
          import_key: string;
        } => record !== null,
      );

    /*
     * Insert history in bulk.
     */

    if (historyRecords.length > 0) {
      const { error: historyError } = await supabase.from("listening_history").upsert(historyRecords, {
        onConflict: "import_key",
        ignoreDuplicates: true,
      });

      if (historyError) {
        throw new Error(`Listening history import failed: ${historyError.message}`);
      }
    }

    /*
     * ==================================================
     * RESULT
     * ==================================================
     */

    return NextResponse.json({
      success: true,
      received: records.length,
      musicRecords: musicRecords.length,
      artists: artistNames.length,
      albums: albums.length,
      songs: uniqueSongs.length,
      history: historyRecords.length,
    });
  } catch (error) {
    console.error("Spotify import error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Spotify import failed.",
      },
      { status: 500 },
    );
  }
}
