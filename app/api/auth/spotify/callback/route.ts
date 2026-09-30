import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const error = request.nextUrl.searchParams.get("error");

  if (error) {
    return NextResponse.json(
      {
        error: `Spotify authorization failed: ${error}`,
      },
      { status: 400 },
    );
  }

  if (!code) {
    return NextResponse.json(
      {
        error: "Authorization code is missing",
      },
      { status: 400 },
    );
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.json(
      {
        error: "Spotify environment variables are missing",
      },
      { status: 500 },
    );
  }

  // Exchange authorization code for tokens
  const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: "Basic " + Buffer.from(`${clientId}:${clientSecret}`).toString("base64"),
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok) {
    return NextResponse.json(
      {
        error: "Failed to exchange authorization code",
        details: tokenData,
      },
      { status: 400 },
    );
  }

  const accessToken = tokenData.access_token;
  const refreshToken = tokenData.refresh_token;

  // Get Spotify profile
  const profileResponse = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  const profileText = await profileResponse.text();

  if (!profileResponse.ok) {
    return NextResponse.json(
      {
        error: "Failed to fetch Spotify profile",
        status: profileResponse.status,
        details: profileText,
      },
      { status: 400 },
    );
  }

  let profile;

  try {
    profile = JSON.parse(profileText);
  } catch {
    return NextResponse.json(
      {
        error: "Spotify returned an invalid profile response",
        details: profileText,
      },
      { status: 400 },
    );
  }

  // Redirect back to dashboard
  const response = NextResponse.redirect("http://127.0.0.1:3000/dashboard");

  // Store access token in HTTP-only cookie
  response.cookies.set("spotify_access_token", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: tokenData.expires_in ?? 3600,
  });

  // Store refresh token in HTTP-only cookie
  if (refreshToken) {
    response.cookies.set("spotify_refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return response;
}
