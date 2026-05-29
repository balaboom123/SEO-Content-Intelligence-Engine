import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { exportToGoogleSheet } from "@/lib/gsheet";
import type { ExportGSheetRequest } from "@/types";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as ExportGSheetRequest;

  if (!body.search_id) {
    return NextResponse.json({ error: "search_id is required" }, { status: 400 });
  }

  const { data: search, error: searchError } = await supabase
    .from("searches")
    .select("*")
    .eq("id", body.search_id)
    .single();

  if (searchError || !search) {
    return NextResponse.json({ error: "Search not found" }, { status: 404 });
  }

  const { data: serpResults } = await supabase
    .from("serp_results")
    .select("*")
    .eq("search_id", body.search_id)
    .order("rank");

  const { data: entities } = await supabase
    .from("entities")
    .select("*")
    .in(
      "serp_result_id",
      (serpResults ?? []).map((r) => r.id)
    );

  const { data: clusters } = await supabase
    .from("entity_clusters")
    .select("*")
    .eq("search_id", body.search_id);

  const email = body.email || user.email;

  if (!email) {
    return NextResponse.json({ error: "Email is required for sharing" }, { status: 400 });
  }

  try {
    const spreadsheetUrl = await exportToGoogleSheet(
      search,
      serpResults ?? [],
      entities ?? [],
      clusters ?? [],
      email
    );

    return NextResponse.json({ spreadsheet_url: spreadsheetUrl });
  } catch (error) {
    console.error("Export failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Export failed. Please try again." }, { status: 500 });
  }
}
