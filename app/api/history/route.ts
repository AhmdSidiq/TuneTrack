import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const PAGE_SIZE = 50;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const page = Math.max(Number.parseInt(searchParams.get("page") ?? "1", 10), 1);

    const search = searchParams.get("search")?.trim() ?? "";
    const platform = searchParams.get("platform") ?? "all";

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = supabase
      .from("listening_history")
      .select(
        `
    id,
    played_at,
    ms_played,
    estimated_ms_played,
    platform,
    skipped,
    shuffle,
    song_id,
    songs!inner (
      id,
      title,
      spotify_uri,
      artists (
        id,
        name
      ),
      albums (
        id,
        name
      )
    )
    `,
        { count: "exact" },
      )
      .order("played_at", { ascending: false })
      .range(from, to);

    if (platform !== "all") {
      query = query.eq("platform", platform);
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,artist.ilike.%${search}%`);
    }

    const { data, error, count } = await query;

    if (error) {
      throw new Error(error.message);
    }

    const history = (data ?? []).map((item: any) => {
      const song = item.songs;
      const artist = song?.artists;
      const album = song?.albums;

      const actualMs = Number(item.ms_played ?? 0);
      const estimatedMs = Number(item.estimated_ms_played ?? 0);

      const listenedMs = actualMs > 0 ? actualMs : estimatedMs;

      return {
        id: item.id,
        playedAt: item.played_at,

        song: {
          id: song?.id ?? item.song_id,
          title: song?.title ?? "Unknown Song",
          artist: artist?.name ?? "Unknown Artist",
          album: album?.name ?? null,
          spotifyUri: song?.spotify_uri ?? null,
        },

        listenedMs,
        msPlayed: actualMs,
        estimatedMsPlayed: estimatedMs,

        platform: item.platform ?? "Unknown",
        skipped: Boolean(item.skipped),
        shuffle: Boolean(item.shuffle),
      };
    });

    const total = count ?? 0;
    const totalPages = Math.ceil(total / PAGE_SIZE);

    return NextResponse.json({
      success: true,
      history,
      pagination: {
        page,
        pageSize: PAGE_SIZE,
        total,
        totalPages,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("History API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load listening history.",
      },
      { status: 500 },
    );
  }
}
