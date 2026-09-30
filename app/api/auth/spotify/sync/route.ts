import { NextRequest, NextResponse } from "next/server";
import { getValidSpotifyAccessToken } from "@/lib/spotify";
import { supabase } from "@/lib/supabase";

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
    // 1. Validate access token / refresh if necessary
    const tokenResult = await getValidSpotifyAccessToken(accessToken, refreshToken);

    // 2. Get recently played from Spotify
    const spotifyResponse = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=50", {
      headers: {
        Authorization: `Bearer ${tokenResult.accessToken}`,
      },
      cache: "no-store",
    });

    const spotifyData = await spotifyResponse.json();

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

    let inserted = 0;
    let skipped = 0;

    // 3. Process every played track
    for (const item of items) {
      const track = item.track;

      if (!track) {
        skipped++;
        continue;
      }

      const artist = track.artists?.[0];

      if (!artist) {
        skipped++;
        continue;
      }

      // --------------------------------
      // Artist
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

      if (artistError) {
        throw artistError;
      }

      // --------------------------------
      // Album
      // --------------------------------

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

      // --------------------------------
      // Song
      // --------------------------------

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

      // --------------------------------
      // Listening history
      // --------------------------------

      const { error: historyError } = await supabase.from("listening_history").insert({
        song_id: songData.id,
        played_at: item.played_at,
        ms_played: track.duration_ms ?? 0,
        platform: "Spotify",
        skipped: false,
        shuffle: false,
      });

      if (historyError) {
        throw historyError;
      }

      inserted++;
    }

    const response = NextResponse.json({
      success: true,
      spotifyItems: items.length,
      inserted,
      skipped,
    });

    // 4. Save refreshed tokens if necessary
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
      },
      { status: 500 },
    );
  }
}
