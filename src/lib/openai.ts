import OpenAI from "openai";
import type {
  ExtractedEntity,
  ExtractionBatchResponse,
  ClusteringResponse,
  ClusterResult,
} from "@/types";

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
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
    model: "gpt-4o-mini",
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
  const parsed = JSON.parse(text) as ExtractionBatchResponse;

  if (!parsed.articles) {
    return { articles: [] };
  }

  return parsed;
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
    model: "gpt-4o-mini",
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
  const parsed = JSON.parse(text) as ClusteringResponse;

  return parsed.clusters ?? [];
}
