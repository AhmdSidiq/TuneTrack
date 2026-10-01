export async function refreshSpotifyAccessToken(refreshToken: string) {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Spotify environment variables are missing");
  }

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: "Basic " + Buffer.from(`${clientId}:${clientSecret}`).toString("base64"),
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`Spotify token refresh failed: ${JSON.stringify(data)}`);
  }

  if (!data.access_token) {
    throw new Error("Spotify did not return a new access token");
  }

  return {
    accessToken: data.access_token as string,
    expiresIn: (data.expires_in ?? 3600) as number,

    // Spotify may return a new refresh token.
    // If it doesn't, keep using the existing one.
    refreshToken: (data.refresh_token as string | undefined) ?? refreshToken,
  };
}

export async function getValidSpotifyAccessToken(accessToken: string, refreshToken: string) {
  // Check whether the current access token is still valid
  const response = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  // Token is still valid
  if (response.ok) {
    return {
      accessToken,
      refreshToken,
      refreshed: false,
      expiresIn: 3600,
    };
  }

  // Only refresh when Spotify says the token is unauthorized
  if (response.status === 429) {
    throw new Error("Spotify API quota exceeded. Please wait before syncing again.");
  }

  if (response.status !== 401) {
    throw new Error(`Spotify API request failed with status ${response.status}`);
  }

  // Access token expired → refresh it
  const result = await refreshSpotifyAccessToken(refreshToken);

  return {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    refreshed: true,
    expiresIn: result.expiresIn,
  };
}
