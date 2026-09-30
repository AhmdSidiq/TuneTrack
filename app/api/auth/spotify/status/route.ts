import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("spotify_access_token")?.value;

  if (!accessToken) {
    return NextResponse.json({
      connected: false,
    });
  }

  const spotifyResponse = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!spotifyResponse.ok) {
    return NextResponse.json({
      connected: false,
    });
  }

  const profile = await spotifyResponse.json();

  return NextResponse.json({
    connected: true,
    spotify: {
      id: profile.id,
      display_name: profile.display_name,
      email: profile.email,
      country: profile.country,
    },
  });
}
