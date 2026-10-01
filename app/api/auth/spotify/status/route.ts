import { NextRequest, NextResponse } from "next/server";

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

type SpotifyTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
};

type SpotifyProfile = {
  id?: string;
  display_name?: string | null;
  email?: string | null;
  country?: string | null;
};

async function refreshSpotifyToken(refreshToken: string): Promise<SpotifyTokenResponse | null> {
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
    console.error("Spotify client credentials are missing.");

    return null;
  }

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
    const errorText = await response.text();

    console.error("Spotify token refresh failed:", errorText);

    return null;
  }

  return (await response.json()) as SpotifyTokenResponse;
}

async function getSpotifyProfile(accessToken: string): Promise<{
  response: Response;
  profile: SpotifyProfile | null;
}> {
  const response = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return {
      response,
      profile: null,
    };
  }

  const profile = (await response.json()) as SpotifyProfile;

  return {
    response,
    profile,
  };
}

export async function GET(request: NextRequest) {
  try {
    let accessToken = request.cookies.get("spotify_access_token")?.value;

    const refreshToken = request.cookies.get("spotify_refresh_token")?.value;

    /*
     * --------------------------------------------------
     * 1. No access token
     * --------------------------------------------------
     */

    if (!accessToken) {
      return NextResponse.json({
        connected: false,
      });
    }

    /*
     * --------------------------------------------------
     * 2. Test current access token
     * --------------------------------------------------
     */

    let spotifyResult = await getSpotifyProfile(accessToken);

    /*
     * --------------------------------------------------
     * 3. Access token expired
     *
     * Try using the refresh token.
     * --------------------------------------------------
     */

    if (!spotifyResult.response.ok && refreshToken) {
      const refreshed = await refreshSpotifyToken(refreshToken);

      /*
       * Make sure access_token actually exists
       * and is a string before using it.
       */
      if (!refreshed || typeof refreshed.access_token !== "string") {
        return NextResponse.json({
          connected: false,
        });
      }

      accessToken = refreshed.access_token;

      /*
       * Test the new access token.
       */
      spotifyResult = await getSpotifyProfile(accessToken);

      if (!spotifyResult.response.ok || !spotifyResult.profile) {
        return NextResponse.json({
          connected: false,
        });
      }

      /*
       * --------------------------------------------------
       * 4. Create response with Spotify profile
       * --------------------------------------------------
       */

      const response = NextResponse.json({
        connected: true,
        spotify: {
          id: spotifyResult.profile.id,
          display_name: spotifyResult.profile.display_name ?? null,
          email: spotifyResult.profile.email ?? null,
          country: spotifyResult.profile.country ?? null,
        },
      });

      /*
       * --------------------------------------------------
       * 5. Save new access token
       * --------------------------------------------------
       */

      response.cookies.set("spotify_access_token", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: typeof refreshed.expires_in === "number" ? refreshed.expires_in : 3600,
      });

      /*
       * --------------------------------------------------
       * 6. Spotify may rotate refresh token
       * --------------------------------------------------
       */

      if (typeof refreshed.refresh_token === "string") {
        response.cookies.set("spotify_refresh_token", refreshed.refresh_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
        });
      }

      return response;
    }

    /*
     * --------------------------------------------------
     * 7. Access token is invalid and there is no
     *    usable refresh token.
     * --------------------------------------------------
     */

    if (!spotifyResult.response.ok || !spotifyResult.profile) {
      return NextResponse.json({
        connected: false,
      });
    }

    /*
     * --------------------------------------------------
     * 8. Access token is still valid
     * --------------------------------------------------
     */

    return NextResponse.json({
      connected: true,
      spotify: {
        id: spotifyResult.profile.id,
        display_name: spotifyResult.profile.display_name ?? null,
        email: spotifyResult.profile.email ?? null,
        country: spotifyResult.profile.country ?? null,
      },
    });
  } catch (error) {
    console.error("Spotify status check error:", error);

    return NextResponse.json(
      {
        connected: false,
      },
      {
        status: 500,
      },
    );
  }
}
