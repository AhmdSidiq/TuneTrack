import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabase.rpc("get_all_time_top_albums");

    if (error) {
      console.error("All-time top albums error:", error);

      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 },
      );
    }

    const albums = (data ?? []).slice(0, 100).map((album: any, index: number) => ({
      rank: index + 1,
      id: album.album_id,
      name: album.album,
      artist: album.artist ?? "Unknown Artist",
      playCount: Number(album.play_count),
      listeningHours: Number(album.listening_hours),
    }));

    return NextResponse.json({
      success: true,
      totalAlbums: albums.length,
      albums,
    });
  } catch (error) {
    console.error("Unexpected all-time top albums error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load all-time top albums",
      },
      { status: 500 },
    );
  }
}
