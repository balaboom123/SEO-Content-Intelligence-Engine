import OpenAI from "openai";
import type {
  EntityType,
  ExtractedEntity,
  ExtractionBatchResponse,
  ExtractionResult,
  ClusterResult,
} from "@/types";

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

const VALID_ENTITY_TYPES = new Set<EntityType>([
  "telecom_brand", "price", "plan_feature",
  "contract_term", "speed", "data_limit", "promotion",
]);

// LLM output is untrusted — validate shape before it flows into the DB.
function sanitizeEntities(raw: unknown): ExtractedEntity[] {
  if (!Array.isArray(raw)) return [];
  const entities: ExtractedEntity[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const e = item as Record<string, unknown>;
    if (typeof e.name !== "string" || !e.name.trim()) continue;
    if (typeof e.type !== "string" || !VALID_ENTITY_TYPES.has(e.type as EntityType)) continue;
    const count =
      typeof e.count === "number" && Number.isFinite(e.count)
        ? Math.max(1, Math.trunc(e.count))
        : 1;
    entities.push({ name: e.name.trim().slice(0, 200), type: e.type as EntityType, count });
  }
  return entities;
}

const ENTITY_EXTRACTION_SYSTEM = `You are an SEO entity extraction specialist for Traditional Chinese content about mobile and telecom plans.

Extract all named entities from each article and classify each into exactly one type:
- telecom_brand: carrier names (中華電信, 遠傳, 台灣大哥大, 台灣之星, 亞太電信, etc.)
- price: monetary values related to plan pricing (499元, 599/月, etc.)
- plan_feature: plan characteristics (不降速, 吃到飽, 網內互打免費, etc.)
- contract_term: contract/commitment details (24個月, 攜碼, 續約, NP, etc.)
- speed: network speed references (4G, 5G, 21Mbps, etc.)
- data_limit: data caps or throttling details (前10GB, 超過降速, etc.)
- promotion: promotional offers or campaigns (雙11, 限時優惠, 學生方案, etc.)

Count how many times each entity appears. Return valid JSON only.`;

export async function extractEntitiesBatch(
  articles: { index: number; content: string }[]
): Promise<ExtractionBatchResponse> {
  const articlesText = articles
    .map((a) => `--- Article ${a.index} ---\n${a.content}`)
    .join("\n\n");

  const response = await getOpenAI().chat.completions.create({
    model: "gpt-5.4-mini",
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: ENTITY_EXTRACTION_SYSTEM },
      {
        role: "user",
        content: `Extract entities from these ${articles.length} article(s):\n\n${articlesText}\n\nReturn JSON: { "articles": [{ "article_index": <number>, "entities": [{ "name": "...", "type": "...", "count": <number> }] }] }`,
      },
    ],
  });

  const text = response.choices[0].message.content ?? "{}";
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { articles: [] };
  }

  const rawArticles = (parsed as { articles?: unknown }).articles;
  if (!Array.isArray(rawArticles)) {
    return { articles: [] };
  }

  const validatedArticles: ExtractionResult[] = [];
  for (const item of rawArticles) {
    if (!item || typeof item !== "object") continue;
    const a = item as Record<string, unknown>;
    if (typeof a.article_index !== "number" || !Number.isFinite(a.article_index)) continue;
    validatedArticles.push({
      article_index: a.article_index,
      entities: sanitizeEntities(a.entities),
    });
  }

  return { articles: validatedArticles };
}

const CLUSTERING_SYSTEM = `You are an SEO analyst. Group the provided entities into 3-6 meaningful topic clusters. Each cluster should represent a distinct SEO content angle or subtopic that a content writer could target. Return valid JSON only.`;

export async function clusterEntities(
  keyword: string,
  allEntities: ExtractedEntity[]
): Promise<ClusterResult[]> {
  const uniqueEntities = Array.from(
    new Map(allEntities.map((e) => [e.name, e])).values()
  );

  const entityList = uniqueEntities
    .map((e) => `${e.name} (${e.type}, total: ${e.count})`)
    .join("\n");

  const response = await getOpenAI().chat.completions.create({
    model: "gpt-5.4-mini",
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: CLUSTERING_SYSTEM },
      {
        role: "user",
        content: `Keyword: "${keyword}"\n\nEntities extracted from top 10 Google results:\n${entityList}\n\nReturn JSON: { "clusters": [{ "name": "...", "description": "...", "entities": ["entity1", "entity2", ...] }] }`,
      },
    ],
  });

  const text = response.choices[0].message.content ?? "{}";
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }

  const rawClusters = (parsed as { clusters?: unknown }).clusters;
  if (!Array.isArray(rawClusters)) return [];

  const clusters: ClusterResult[] = [];
  for (const item of rawClusters) {
    if (!item || typeof item !== "object") continue;
    const c = item as Record<string, unknown>;
    if (typeof c.name !== "string" || !c.name.trim()) continue;
    const entityNames = Array.isArray(c.entities)
      ? c.entities.filter((n): n is string => typeof n === "string")
      : [];
    clusters.push({
      name: c.name.trim().slice(0, 200),
      description: typeof c.description === "string" ? c.description.slice(0, 1000) : "",
      entities: entityNames,
    });
  }

  return clusters;
}
