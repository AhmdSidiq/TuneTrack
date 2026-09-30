import { NextRequest, NextResponse } from "next/server";
import { getValidSpotifyAccessToken } from "@/lib/spotify";

export async function GET(request: NextRequest) {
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
    // Check access token and refresh automatically if needed
    const tokenResult = await getValidSpotifyAccessToken(accessToken, refreshToken);

    // Get recently played tracks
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
          error: "Failed to fetch recently played tracks",
          details: spotifyData,
        },
        { status: spotifyResponse.status },
      );
    }

    const items = spotifyData.items.map((item: any) => ({
      playedAt: item.played_at,

      track: {
        id: item.track.id,
        name: item.track.name,
        uri: item.track.uri,
      },

      artists: item.track.artists.map((artist: any) => ({
        id: artist.id,
        name: artist.name,
      })),

      album: {
        id: item.track.album.id,
        name: item.track.album.name,
      },
    }));

    const response = NextResponse.json({
      success: true,
      count: items.length,
      items,
    });

    // If access token was refreshed, update cookies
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
    console.error("Recently played error:", error);

    return NextResponse.json(
      {
        error: "Failed to fetch recently played tracks",
      },
      { status: 500 },
    );
  }
}
