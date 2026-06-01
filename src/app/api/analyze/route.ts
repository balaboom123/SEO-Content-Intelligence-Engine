import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { searchGoogle } from "@/lib/serper";
import { scrapePages } from "@/lib/scraper";
import { extractEntitiesBatch, clusterEntities } from "@/lib/openai";
import { AnalyzeRequestSchema } from "@/lib/validation";
import type { ExtractedEntity } from "@/types";

export const maxDuration = 60;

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

  if (!process.env.SERPER_API_KEY || !process.env.OPENAI_API_KEY) {
    console.error("Missing required API keys: SERPER_API_KEY or OPENAI_API_KEY");
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  // This endpoint fans out to Serper + 10 scrapes + multiple LLM calls, so it
  // burns paid/free-tier API quota on every request. Three limits protect that:
  //   1. per-user burst    — smooths spikes
  //   2. per-user daily    — fair cap so one user can't hog the budget
  //   3. global daily      — hard ceiling that protects the free tier overall
  // Windows are rolling (last N ms) to avoid timezone-dependent reset bugs.
  const BURST_LIMIT = 5; // per user, per minute
  const PER_USER_DAILY_LIMIT = 10; // per user, per 24h
  const GLOBAL_DAILY_LIMIT = 20; // all users combined, per 24h
  const now = Date.now();
  const minuteStart = new Date(now - 60_000).toISOString();
  const dayStart = new Date(now - 86_400_000).toISOString();

  const [burst, userDaily, globalDaily] = await Promise.all([
    supabase
      .from("searches")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", minuteStart),
    supabase
      .from("searches")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", dayStart),
    supabase
      .from("searches")
      .select("id", { count: "exact", head: true })
      .gte("created_at", dayStart),
  ]);

  if ((burst.count ?? 0) >= BURST_LIMIT) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  if ((userDaily.count ?? 0) >= PER_USER_DAILY_LIMIT) {
    return NextResponse.json(
      { error: "Daily limit reached. You can run up to 10 analyses per day." },
      { status: 429 }
    );
  }

  if ((globalDaily.count ?? 0) >= GLOBAL_DAILY_LIMIT) {
    return NextResponse.json(
      { error: "The service is at capacity for today. Please try again tomorrow." },
      { status: 503 }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = AnalyzeRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const keyword = parsed.data.keyword;

  const { data: search, error: searchError } = await supabase
    .from("searches")
    .insert({ user_id: user.id, keyword, status: "processing" })
    .select()
    .single();

  if (searchError || !search) {
    return NextResponse.json({ error: "Failed to create search" }, { status: 500 });
  }

  try {
    const serperData = await searchGoogle(keyword);
    const organicResults = serperData.organic?.slice(0, 10) ?? [];

    const urls = organicResults.map((r) => r.link);
    const scrapedContents = await scrapePages(urls);

    const serpInserts = organicResults.map((r, i) => ({
      search_id: search.id,
      rank: r.position ?? i + 1,
      title: r.title,
      url: r.link,
      snippet: r.snippet,
      content: scrapedContents[i],
    }));

    const { data: serpResults, error: serpError } = await supabase
      .from("serp_results")
      .insert(serpInserts)
      .select();

    if (serpError || !serpResults) {
      throw new Error("Failed to insert SERP results");
    }

    const allExtracted: { serpResultId: string; entities: ExtractedEntity[] }[] = [];
    const articlesWithContent = serpResults
      .map((r, i) => ({ serpResult: r, content: scrapedContents[i], index: i }))
      .filter((a) => a.content !== null);

    const batchSize = 3;
    for (let i = 0; i < articlesWithContent.length; i += batchSize) {
      const batch = articlesWithContent.slice(i, i + batchSize);
      const batchInput = batch.map((a) => ({
        index: a.index,
        content: a.content!,
      }));

      const result = await extractEntitiesBatch(batchInput);

      for (const articleResult of result.articles) {
        const matchedArticle = batch.find((b) => b.index === articleResult.article_index);
        if (matchedArticle) {
          allExtracted.push({
            serpResultId: matchedArticle.serpResult.id,
            entities: articleResult.entities,
          });
        }
      }
    }

    for (const extracted of allExtracted) {
      if (extracted.entities.length === 0) continue;

      const entityInserts = extracted.entities.map((e) => ({
        serp_result_id: extracted.serpResultId,
        name: e.name,
        entity_type: e.type,
        count: e.count,
      }));

      await supabase.from("entities").insert(entityInserts);

      const totalCount = extracted.entities.reduce((sum, e) => sum + e.count, 0);
      await supabase
        .from("serp_results")
        .update({ entity_count: totalCount })
        .eq("id", extracted.serpResultId);
    }

    const flatEntities: ExtractedEntity[] = allExtracted.flatMap((e) => e.entities);
    const clusterResults = await clusterEntities(keyword, flatEntities);

    if (clusterResults.length > 0) {
      const clusterInserts = clusterResults.map((c) => ({
        search_id: search.id,
        cluster_name: c.name,
        description: c.description,
        entities: c.entities.map((name) => {
          const found = flatEntities.find((e) => e.name === name);
          return {
            name,
            type: found?.type ?? "plan_feature",
            total_count: found?.count ?? 1,
          };
        }),
      }));

      await supabase.from("entity_clusters").insert(clusterInserts);
    }

    await supabase
      .from("searches")
      .update({ status: "completed" })
      .eq("id", search.id);

    const { data: fullSearch } = await supabase
      .from("searches")
      .select(`
        *,
        serp_results (*, entities (*)),
        entity_clusters (*)
      `)
      .eq("id", search.id)
      .single();

    return NextResponse.json({ search: fullSearch });
  } catch (error) {
    await supabase
      .from("searches")
      .update({ status: "failed" })
      .eq("id", search.id);

    console.error("Analysis failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Analysis failed. Please try again." }, { status: 500 });
  }
}
