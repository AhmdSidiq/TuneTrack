import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabase.rpc("get_all_time_top_songs");

    if (error) {
      console.error("All-time top songs error:", error);

      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 },
      );
    }

    const songs = (data ?? []).slice(0, 100).map((song: any, index: number) => ({
      rank: index + 1,
      id: song.song_id,
      title: song.song,
      artist: song.artist ?? "Unknown Artist",
      album: song.album ?? null,
      spotifyUri: song.spotify_uri ?? null,
      playCount: Number(song.play_count),
      listeningHours: Number(song.listening_hours),
    }));

    return NextResponse.json({
      success: true,
      totalSongs: songs.length,
      songs,
    });
  } catch (error) {
    console.error("Unexpected all-time top songs error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load all-time top songs",
      },
      { status: 500 },
    );
  }
}
