import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: searches, error } = await supabase
    .from("searches")
    .select("id, keyword, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch searches:", error.message);
    return NextResponse.json({ error: "Failed to fetch searches" }, { status: 500 });
  }

  return NextResponse.json({ searches });
}
