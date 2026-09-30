import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabase.rpc("get_all_time_top_artists");

    if (error) {
      console.error("All-time top artists error:", error);

      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 },
      );
    }

    const artists = (data ?? []).slice(0, 100).map((artist: any, index: number) => ({
      rank: index + 1,
      id: artist.artist_id,
      name: artist.artist,
      playCount: Number(artist.play_count),
      listeningHours: Number(artist.listening_hours),
    }));

    return NextResponse.json({
      success: true,
      totalArtists: artists.length,
      artists,
    });
  } catch (error) {
    console.error("Unexpected all-time top artists error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load all-time top artists",
      },
      { status: 500 },
    );
  }
}
