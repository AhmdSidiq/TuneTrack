import { NextResponse } from "next/server";

type SpotifyOEmbedResponse = {
  thumbnail_url?: string | null;
  title?: string;
};

type ArtworkCache = {
  image: string;
  expiresAt: number;
};

// =========================================================
// CACHE
// =========================================================

const artworkCache = new Map<string, ArtworkCache>();

// Cache artwork selama 24 jam
const CACHE_DURATION = 24 * 60 * 60 * 1000;

// Maximum request bersamaan ke oEmbed
const CONCURRENCY = 5;

// =========================================================
// SPOTIFY URI → SPOTIFY URL
// =========================================================

function spotifyUriToUrl(uri: string): string | null {
  if (!uri) {
    return null;
  }

  // spotify:track:XXXXXXXX
  if (uri.startsWith("spotify:track:")) {
    const id = uri.replace("spotify:track:", "");

    return `https://open.spotify.com/track/${id}`;
  }

  // https://open.spotify.com/track/XXXXXXXX
  if (uri.includes("open.spotify.com/track/")) {
    return uri.split("?")[0];
  }

  return null;
}

// =========================================================
// FETCH ARTWORK FROM OEMBED
// =========================================================

async function fetchArtwork(spotifyUrl: string): Promise<string | null> {
  const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`;

  const response = await fetch(oembedUrl, {
    method: "GET",
    cache: "force-cache",
  });

  if (!response.ok) {
    console.error(`Spotify oEmbed failed: ${response.status}`);

    return null;
  }

  const data: SpotifyOEmbedResponse = await response.json();

  return data.thumbnail_url ?? null;
}

// =========================================================
// GET ARTWORK
// =========================================================

async function getArtwork(spotifyUrl: string): Promise<string | null> {
  const cached = artworkCache.get(spotifyUrl);

  // Cache masih valid
  if (cached && cached.expiresAt > Date.now()) {
    return cached.image;
  }

  // Cache expired
  if (cached) {
    artworkCache.delete(spotifyUrl);
  }

  const image = await fetchArtwork(spotifyUrl);

  if (!image) {
    return null;
  }

  // Simpan ke cache
  artworkCache.set(spotifyUrl, {
    image,
    expiresAt: Date.now() + CACHE_DURATION,
  });

  return image;
}

// =========================================================
// POST
// =========================================================

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const spotifyUris: string[] = Array.isArray(body?.spotifyUris)
      ? body.spotifyUris.filter((uri: unknown): uri is string => typeof uri === "string")
      : [];

    if (spotifyUris.length === 0) {
      return NextResponse.json({
        success: true,
        artwork: {},
        stats: {
          requested: 0,
          loaded: 0,
          cached: 0,
        },
      });
    }

    // Remove duplicate Spotify URIs
    const uniqueUris = [...new Set(spotifyUris)];

    const artwork: Record<string, string> = {};

    let cachedCount = 0;
    let fetchedCount = 0;

    // =====================================================
    // PREPARE REQUESTS
    // =====================================================

    const requests = uniqueUris
      .map((uri) => {
        const spotifyUrl = spotifyUriToUrl(uri);

        if (!spotifyUrl) {
          return null;
        }

        return {
          uri,
          spotifyUrl,
        };
      })
      .filter(
        (
          item,
        ): item is {
          uri: string;
          spotifyUrl: string;
        } => Boolean(item),
      );

    // =====================================================
    // PROCESS IN SMALL BATCHES
    // =====================================================

    for (let i = 0; i < requests.length; i += CONCURRENCY) {
      const batch = requests.slice(i, i + CONCURRENCY);

      const results = await Promise.all(
        batch.map(async (item) => {
          const cached = artworkCache.get(item.spotifyUrl);

          if (cached && cached.expiresAt > Date.now()) {
            cachedCount++;

            return {
              ...item,
              image: cached.image,
            };
          }

          try {
            const image = await getArtwork(item.spotifyUrl);

            if (image) {
              fetchedCount++;
            }

            return {
              ...item,
              image,
            };
          } catch (error) {
            console.error(`Artwork failed for ${item.uri}:`, error);

            return {
              ...item,
              image: null,
            };
          }
        }),
      );

      // ===================================================
      // SAVE RESULTS
      // ===================================================

      for (const result of results) {
        if (!result.image) {
          continue;
        }

        // Original spotify URI
        artwork[result.uri] = result.image;

        // Spotify URL
        artwork[result.spotifyUrl] = result.image;
      }
    }

    return NextResponse.json({
      success: true,
      artwork,

      stats: {
        requested: uniqueUris.length,
        loaded: Object.keys(artwork).length / 2,
        cached: cachedCount,
        fetched: fetchedCount,
      },
    });
  } catch (error) {
    console.error("Artwork endpoint error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load Spotify artwork.",
      },
      {
        status: 500,
      },
    );
  }
}
