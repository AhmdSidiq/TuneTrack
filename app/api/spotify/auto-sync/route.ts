import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID!;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET!;
const SPOTIFY_REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI!;

type SpotifyTrack = {
  uri?: string;
  name?: string;
  duration_ms?: number;
  artists?: {
    id?: string;
    name?: string;
  }[];
  album?: {
    id?: string;
    name?: string;
    artists?: {
      id?: string;
      name?: string;
    }[];
  };
};

type SpotifyRecentlyPlayedItem = {
  track: SpotifyTrack;
  played_at: string;
};

type SpotifyRecentlyPlayedResponse = {
  items?: SpotifyRecentlyPlayedItem[];
};

async function refreshSpotifyToken(refreshToken: string) {
  const basicAuth = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64");

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
}

async function getValidAccessToken() {
  const cookieStore = await cookies();

  let accessToken = cookieStore.get("spotify_access_token")?.value;
  const refreshToken = cookieStore.get("spotify_refresh_token")?.value;

  if (!accessToken) {
    return null;
  }

  // Test current token
  const testResponse = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=1", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (testResponse.ok) {
    return {
      accessToken,
      refreshed: false,
      refreshToken,
    };
  }

  if (!refreshToken) {
    return null;
  }

  const refreshed = await refreshSpotifyToken(refreshToken);

  if (!refreshed?.access_token) {
    return null;
  }

  accessToken = refreshed.access_token;

  if (!accessToken) {
    return null;
  }

  if (refreshed.refresh_token) {
    cookieStore.set("spotify_refresh_token", refreshed.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  }

  cookieStore.set("spotify_access_token", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return {
    accessToken,
    refreshed: true,
    refreshToken: refreshed.refresh_token ?? refreshToken,
  };
}

export async function GET() {
  try {
    const tokenData = await getValidAccessToken();

    if (!tokenData) {
      return NextResponse.json(
        {
          success: false,
          connected: false,
          message: "Spotify is not connected.",
        },
        { status: 401 },
      );
    }

    const response = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=50", {
      headers: {
        Authorization: `Bearer ${tokenData.accessToken}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const errorText = await response.text();

      return NextResponse.json(
        {
          success: false,
          connected: true,
          message: "Failed to fetch Spotify recently played.",
          error: errorText,
        },
        { status: response.status },
      );
    }

    const spotifyData = (await response.json()) as SpotifyRecentlyPlayedResponse;

    const items = spotifyData.items ?? [];

    let inserted = 0;
    let skipped = 0;

    for (const item of items) {
      const track = item.track;

      if (!track?.uri || !track.name) {
        continue;
      }

      const artist = track.artists?.[0];

      if (!artist?.name) {
        continue;
      }

      const album = track.album;

      // --------------------------------
      // ARTIST
      // --------------------------------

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

      if (artistError || !artistData) {
        console.error("Auto sync artist error:", artistError);
        continue;
      }

      // --------------------------------
      // ALBUM
      // --------------------------------

      let albumId: number | null = null;

      if (album?.name) {
        const { data: albumData, error: albumError } = await supabase
          .from("albums")
          .upsert(
            {
              name: album.name,
              artist_id: artistData.id,
            },
            {
              onConflict: "name,artist_id",
            },
          )
          .select("id")
          .single();

        if (albumError) {
          console.error("Auto sync album error:", albumError);
        } else {
          albumId = albumData?.id ?? null;
        }
      }

      // --------------------------------
      // SONG
      // --------------------------------

      const { data: songData, error: songError } = await supabase
        .from("songs")
        .upsert(
          {
            title: track.name,
            artist_id: artistData.id,
            album_id: albumId,
            spotify_uri: track.uri,
          },
          {
            onConflict: "spotify_uri",
          },
        )
        .select("id")
        .single();

      if (songError || !songData) {
        console.error("Auto sync song error:", songError);
        continue;
      }

      // --------------------------------
      // DUPLICATE KEY
      // --------------------------------

      const importKey = `spotify:${track.uri}:${item.played_at}`;

      // --------------------------------
      // LISTENING HISTORY
      // --------------------------------

      const { data: historyData, error: historyError } = await supabase
        .from("listening_history")
        .upsert(
          {
            song_id: songData.id,
            played_at: item.played_at,

            // Spotify Recently Played tidak memberikan
            // actual playback duration.
            ms_played: 0,

            // Kita gunakan full track duration sebagai estimate.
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
        console.error("Auto sync history error:", historyError);
        continue;
      }

      if (historyData && historyData.length > 0) {
        inserted++;
      } else {
        skipped++;
      }
    }

    return NextResponse.json({
      success: true,
      connected: true,
      spotifyItems: items.length,
      inserted,
      skipped,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Spotify auto sync error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Spotify auto sync failed.",
      },
      { status: 500 },
    );
  }
}
