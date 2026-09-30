import { NextRequest, NextResponse } from "next/server";
import { refreshSpotifyAccessToken } from "../../../../../lib/spotify";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get("spotify_refresh_token")?.value;

  if (!refreshToken) {
    return NextResponse.json(
      {
        error: "Spotify is not connected",
      },
      { status: 401 },
    );
  }

  try {
    const result = await refreshSpotifyAccessToken(refreshToken);

    const response = NextResponse.json({
      message: "Spotify access token refreshed successfully",
    });

    response.cookies.set("spotify_access_token", result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: result.expiresIn,
    });

    // Spotify can rotate the refresh token.
    if (result.refreshToken !== refreshToken) {
      response.cookies.set("spotify_refresh_token", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }

    return response;
  } catch (error) {
    console.error("Spotify token refresh error:", error);

    return NextResponse.json(
      {
        error: "Failed to refresh Spotify token",
      },
      { status: 500 },
    );
  }
}
