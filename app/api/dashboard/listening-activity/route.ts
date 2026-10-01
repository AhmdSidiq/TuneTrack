import { NextResponse } from "next/server";

import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabase.rpc("get_listening_activity");

    if (error) {
      console.error("Listening activity error:", error);

      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 },
      );
    }

    const activity = (data ?? []).map((item: any) => ({
      month: item.month,
      listeningHours: Number(item.listening_hours),
    }));

    return NextResponse.json({
      success: true,
      activity,
    });
  } catch (error) {
    console.error("Unexpected listening activity error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load listening activity",
      },
      { status: 500 },
    );
  }
}
