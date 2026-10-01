import { NextResponse } from "next/server";

import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabase.rpc("get_dashboard_stats");

    if (error) {
      console.error("Dashboard stats error:", error);

      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 },
      );
    }

    const stats = data?.[0];

    if (!stats) {
      return NextResponse.json({
        success: true,
        stats: {
          listeningHours: 0,
          uniqueSongs: 0,
          uniqueArtists: 0,
          totalPlays: 0,
        },
      });
    }

    return NextResponse.json({
      success: true,
      stats: {
        listeningHours: Number(stats.listening_hours),
        uniqueSongs: Number(stats.unique_songs),
        uniqueArtists: Number(stats.unique_artists),
        totalPlays: Number(stats.total_plays),
      },
    });
  } catch (error) {
    console.error("Unexpected dashboard stats error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load dashboard statistics",
      },
      { status: 500 },
    );
  }
}
