import { NextRequest, NextResponse } from "next/server";

import { getValidSpotifyAccessToken } from "@/lib/spotify";
import { supabase } from "@/lib/supabase";

type SpotifyTrack = {
  uri?: string;
  name?: string;
  type?: string;
  duration_ms?: number;
  artists?: Array<{
    name: string;
  }>;
  album?: {
    name: string;
  };
};

type SpotifyRecentlyPlayedItem = {
  played_at: string;
  track?: SpotifyTrack;
};

type SpotifyRecentlyPlayedResponse = {
  items: SpotifyRecentlyPlayedItem[];
  next: string | null;
  cursors?: {
    after?: string;
    before?: string;
  };
  limit?: number;
  total?: number;
};

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get("spotify_access_token")?.value;

  const refreshToken = request.cookies.get("spotify_refresh_token")?.value;

  if (!accessToken || !refreshToken) {
    return NextResponse.json(
      {
        error: "Spotify is not connected",
      },
      { status: 401 },
    );
  }

  try {
    // ------------------------------------------------------------
    // 1. Validate Spotify access token
    // ------------------------------------------------------------

    const tokenResult = await getValidSpotifyAccessToken(accessToken, refreshToken);

    // ------------------------------------------------------------
    // 2. Pagination configuration
    // ------------------------------------------------------------

    const LIMIT = 50;

    // Safety limit to prevent an unexpected infinite pagination loop.
    const MAX_PAGES = 20;

    let nextUrl: string | null = `https://api.spotify.com/v1/me/player/recently-played?limit=${LIMIT}`;

    let totalSpotifyItems = 0;
    let inserted = 0;
    let skipped = 0;
    let pages = 0;

    // ------------------------------------------------------------
    // 3. Fetch Spotify pages
    // ------------------------------------------------------------

    while (nextUrl && pages < MAX_PAGES) {
      pages++;

      const currentUrl = nextUrl;

      const spotifyResponse: Response = await fetch(currentUrl, {
        headers: {
          Authorization: `Bearer ${tokenResult.accessToken}`,
        },
        cache: "no-store",
      });

      const spotifyData: SpotifyRecentlyPlayedResponse = await spotifyResponse.json();

      if (!spotifyResponse.ok) {
        return NextResponse.json(
          {
            error: "Failed to fetch Spotify listening history",
            details: spotifyData,
          },
          { status: spotifyResponse.status },
        );
      }

      const items = spotifyData.items ?? [];

      totalSpotifyItems += items.length;

      // ----------------------------------------------------------
      // 4. Process every listening event
      // ----------------------------------------------------------

      for (const item of items) {
        const track = item.track;

        // No track
        if (!track) {
          skipped++;
          continue;
        }

        // Only process actual Spotify tracks
        if (!track.uri || !track.uri.startsWith("spotify:track:")) {
          skipped++;
          continue;
        }

        // No artist
        const artist = track.artists?.[0];

        if (!artist) {
          skipped++;
          continue;
        }

        // No album
        if (!track.album) {
          skipped++;
          continue;
        }

        // No track name
        if (!track.name) {
          skipped++;
          continue;
        }

        // No played_at
        if (!item.played_at) {
          skipped++;
          continue;
        }

        // --------------------------------------------------------
        // Artist
        // --------------------------------------------------------

        const { data: artistData, error: artistError } = await supabase
          .from("artists")
          .upsert(
            {
              name: artist.name,
            },
            {
              onConflict: "name",
            },
          )
          .select("id")
          .single();

        if (artistError) {
          throw artistError;
        }

        // --------------------------------------------------------
        // Album
        // --------------------------------------------------------

        const { data: albumData, error: albumError } = await supabase
          .from("albums")
          .upsert(
            {
              name: track.album.name,
              artist_id: artistData.id,
            },
            {
              onConflict: "name,artist_id",
            },
          )
          .select("id")
          .single();

        if (albumError) {
          throw albumError;
        }

        // --------------------------------------------------------
        // Song
        // --------------------------------------------------------

        const { data: songData, error: songError } = await supabase
          .from("songs")
          .upsert(
            {
              title: track.name,
              artist_id: artistData.id,
              album_id: albumData.id,
              spotify_uri: track.uri,
            },
            {
              onConflict: "spotify_uri",
            },
          )
          .select("id")
          .single();

        if (songError) {
          throw songError;
        }

        // --------------------------------------------------------
        // Listening history
        // --------------------------------------------------------

        /*
         * Each actual listening event gets its own unique key.
         *
         * Same song + different played_at
         * = different listening event.
         *
         * Same song + same played_at
         * = duplicate event.
         */

        const importKey = `spotify:${track.uri}:${item.played_at}`;

        const { data: historyData, error: historyError } = await supabase
          .from("listening_history")
          .upsert(
            {
              song_id: songData.id,
              played_at: item.played_at,

              // Spotify Recently Played does not provide actual ms_played.
              ms_played: 0,

              // Use track duration as an estimate.
              estimated_ms_played: track.duration_ms ?? 0,

              platform: "Spotify",
              skipped: false,
              shuffle: false,
              import_key: importKey,
            },
            {
              onConflict: "import_key",
              ignoreDuplicates: true,
            },
          )
          .select("id");

        if (historyError) {
          throw historyError;
        }

        if (historyData && historyData.length > 0) {
          inserted++;
        } else {
          skipped++;
        }
      }

      // ----------------------------------------------------------
      // 5. Move to Spotify's next page
      // ----------------------------------------------------------

      nextUrl = spotifyData.next ?? null;
    }

    // ------------------------------------------------------------
    // 6. Check whether pagination hit the safety limit
    // ------------------------------------------------------------

    const hasMorePages = Boolean(nextUrl);

    // ------------------------------------------------------------
    // 7. Build response
    // ------------------------------------------------------------

    const response = NextResponse.json({
      success: true,

      // Total Spotify items received across all pages.
      spotifyItems: totalSpotifyItems,

      // Number of Spotify pages processed.
      pages,

      // New listening events inserted.
      inserted,

      // Existing/invalid listening events skipped.
      skipped,

      // True means the safety limit was reached
      // while Spotify still reported another page.
      hasMorePages,
    });

    // ------------------------------------------------------------
    // 8. Save refreshed Spotify tokens if necessary
    // ------------------------------------------------------------

    if (tokenResult.refreshed) {
      response.cookies.set("spotify_access_token", tokenResult.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: tokenResult.expiresIn,
      });

      response.cookies.set("spotify_refresh_token", tokenResult.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }

    return response;
  } catch (error) {
    console.error("Spotify sync error:", error);

    return NextResponse.json(
      {
        error: "Failed to sync Spotify data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
