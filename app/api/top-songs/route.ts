import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabase";

export async function GET() {
  const { data, error } = await supabase.from("listening_history").select(`
      song_id,
      ms_played,
      songs (
        title,
        artists (
          name
        )
      )
    `);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Group listening history by song
  const songMap = new Map<
    number,
    {
      title: string;
      artist: string;
      playCount: number;
      msPlayed: number;
    }
  >();

  data.forEach((item: any) => {
    const song = item.songs;

    if (!song) return;

    const songId = item.song_id;
    const title = song.title;
    const artist = song.artists?.name ?? "Unknown Artist";

    if (!songMap.has(songId)) {
      songMap.set(songId, {
        title,
        artist,
        playCount: 0,
        msPlayed: 0,
      });
    }

    const current = songMap.get(songId)!;

    current.playCount += 1;
    current.msPlayed += item.ms_played;
  });

  // Convert Map → Array
  const topSongs = Array.from(songMap.entries())
    .map(([songId, song]) => ({
      songId,
      title: song.title,
      artist: song.artist,
      playCount: song.playCount,
      listeningHours: Number((song.msPlayed / 3600000).toFixed(2)),
    }))
    .sort((a, b) => b.playCount - a.playCount);

  return NextResponse.json(topSongs);
}
