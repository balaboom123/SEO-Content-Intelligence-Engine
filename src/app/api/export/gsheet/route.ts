import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { exportToGoogleSheet } from "@/lib/gsheet";
import { ExportGSheetRequestSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user.email_confirmed_at) {
    return NextResponse.json(
      { error: "Please verify your email before using this feature." },
      { status: 403 }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = ExportGSheetRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { search_id } = parsed.data;

  const EXPORT_DAILY_LIMIT = 10;
  const dayStart = new Date(Date.now() - 86_400_000).toISOString();
  const { count: exportsToday } = await supabase
    .from("searches")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", dayStart);

  if ((exportsToday ?? 0) >= EXPORT_DAILY_LIMIT) {
    return NextResponse.json(
      { error: "Daily export limit reached. Please try again tomorrow." },
      { status: 429 }
    );
  }

  const { data: search, error: searchError } = await supabase
    .from("searches")
    .select("*")
    .eq("id", search_id)
    .eq("user_id", user.id)
    .single();

  if (searchError || !search) {
    return NextResponse.json({ error: "Search not found" }, { status: 404 });
  }

  const { data: serpResults } = await supabase
    .from("serp_results")
    .select("*")
    .eq("search_id", search_id)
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
    .eq("search_id", search_id);

  const email = user.email;

  if (!email) {
    return NextResponse.json({ error: "No email associated with your account" }, { status: 400 });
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
