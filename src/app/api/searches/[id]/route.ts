import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { SearchIdParamSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!SearchIdParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid search ID" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!checkRateLimit(`search-detail:${user.id}`, 60_000, 30)) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 }
    );
  }

  const { data: search, error } = await supabase
    .from("searches")
    .select(`
      *,
      serp_results (*, entities (*)),
      entity_clusters (*)
    `)
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !search) {
    return NextResponse.json({ error: "Search not found" }, { status: 404 });
  }

  return NextResponse.json({ search });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!SearchIdParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid search ID" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase.from("searches").delete().eq("id", id).eq("user_id", user.id);

  if (error) {
    console.error("Failed to delete search:", error.message);
    return NextResponse.json({ error: "Failed to delete search" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
