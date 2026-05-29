# SEO Content Intelligence Engine — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack SEO analysis tool that scrapes Google's top 10 results for any keyword, extracts entities via LLM, clusters them, stores in Supabase, and exports to Google Sheets.

**Architecture:** Monolith Next.js 14+ App Router deployed on Vercel. All backend logic runs in Next.js Route Handlers (serverless). Supabase provides PostgreSQL + Auth. OpenAI GPT-4o-mini handles entity extraction and clustering. Google Sheets API (googleapis SDK) handles export.

**Tech Stack:** Next.js 14, TypeScript, shadcn/ui, Tailwind CSS, Recharts, Supabase, Serper.dev, OpenAI, googleapis

---

## File Map

```
SEO-Content-Intelligence-Engine/
├── src/
│   ├── app/
│   │   ├── layout.tsx                     # Root layout: fonts, providers, metadata
│   │   ├── page.tsx                       # Landing page: hero + CTA
│   │   ├── login/page.tsx                 # Login form
│   │   ├── signup/page.tsx                # Signup form
│   │   ├── dashboard/
│   │   │   ├── layout.tsx                 # Dashboard layout (auth guard + header)
│   │   │   ├── page.tsx                   # Keyword input + search history
│   │   │   └── [id]/page.tsx             # Analysis result view + charts
│   │   └── api/
│   │       ├── analyze/route.ts           # POST: full analysis pipeline
│   │       ├── searches/
│   │       │   ├── route.ts               # GET: list user's searches
│   │       │   └── [id]/route.ts          # GET/DELETE: single search
│   │       └── export/
│   │           └── gsheet/route.ts        # POST: export to Google Sheets
│   ├── components/
│   │   ├── ui/                            # shadcn/ui primitives (auto-generated)
│   │   ├── keyword-input.tsx              # Keyword input with submit button
│   │   ├── search-history.tsx             # Table of past searches
│   │   ├── serp-table.tsx                 # Top 10 results table
│   │   ├── entity-bar-chart.tsx           # Entity count per article (Recharts)
│   │   ├── entity-pie-chart.tsx           # Entity type distribution (Recharts)
│   │   └── cluster-treemap.tsx            # Topic cluster visualization (Recharts)
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                  # Browser Supabase client (singleton)
│   │   │   └── server.ts                  # Server Supabase client (per-request)
│   │   ├── serper.ts                      # Serper.dev API: keyword -> top 10 results
│   │   ├── scraper.ts                     # axios+cheerio: URL -> cleaned text
│   │   ├── openai.ts                      # GPT-4o-mini: entity extraction + clustering
│   │   └── gsheet.ts                      # googleapis: create spreadsheet + write data
│   └── types/
│       └── index.ts                       # All shared TypeScript types
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql         # Tables + RLS policies
├── apps-script/
│   └── Code.js                            # Google Apps Script companion
├── middleware.ts                           # Next.js middleware: auth redirect
├── .env.example                           # Environment variable template
├── next.config.ts                         # Next.js config
├── vercel.json                            # Vercel deployment settings
├── tailwind.config.ts                     # Tailwind config (shadcn/ui preset)
├── package.json
└── tsconfig.json
```

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `.env.example`
- Create: `src/app/layout.tsx`, `src/app/page.tsx` (placeholder)

- [ ] **Step 1: Create Next.js project**

Run from the project root (`D:\user\PycharmProject\SEO-Content-Intelligence-Engine`):

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-turbopack
```

When prompted, accept defaults. This scaffolds the Next.js project in the current directory. If it complains about existing files (README, .gitignore), let it overwrite — git tracks the originals.

- [ ] **Step 2: Install project dependencies**

```bash
npm install @supabase/supabase-js @supabase/ssr openai axios cheerio googleapis recharts lucide-react
```

```bash
npm install -D @types/cheerio
```

- [ ] **Step 3: Install shadcn/ui**

```bash
npx shadcn@latest init -d
```

Then install the components we'll use:

```bash
npx shadcn@latest add button card input label table badge separator skeleton toast dropdown-menu avatar
```

- [ ] **Step 4: Create `.env.example`**

```env
# Serper.dev — get key at https://serper.dev
SERPER_API_KEY=

# OpenAI — get key at https://platform.openai.com/api-keys
OPENAI_API_KEY=

# Supabase — get from project settings > API
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Google Sheets — service account credentials
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Also create a `.env.local` by copying `.env.example` and filling in your actual keys. **Do not commit `.env.local`** — it's already in `.gitignore` by default from create-next-app.

- [ ] **Step 5: Verify scaffold runs**

```bash
npm run dev
```

Open `http://localhost:3000` — you should see the default Next.js page. Stop the server with Ctrl+C.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "scaffold: Next.js 14 + shadcn/ui + Tailwind + project deps"
```

---

## Task 2: TypeScript Types

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: Write all shared types**

```typescript
// src/types/index.ts

export type EntityType =
  | "telecom_brand"
  | "price"
  | "plan_feature"
  | "contract_term"
  | "speed"
  | "data_limit"
  | "promotion";

export interface Entity {
  id: string;
  serp_result_id: string;
  name: string;
  entity_type: EntityType;
  count: number;
  created_at: string;
}

export interface SerpResult {
  id: string;
  search_id: string;
  rank: number;
  title: string;
  url: string;
  snippet: string;
  content: string | null;
  entity_count: number;
  created_at: string;
  entities?: Entity[];
}

export interface EntityCluster {
  id: string;
  search_id: string;
  cluster_name: string;
  description: string;
  entities: ClusterEntity[];
  created_at: string;
}

export interface ClusterEntity {
  name: string;
  type: EntityType;
  total_count: number;
}

export interface Search {
  id: string;
  user_id: string;
  keyword: string;
  status: "pending" | "processing" | "completed" | "failed";
  created_at: string;
  serp_results?: SerpResult[];
  entity_clusters?: EntityCluster[];
}

// Serper.dev API response shape
export interface SerperOrganicResult {
  title: string;
  link: string;
  snippet: string;
  position: number;
}

export interface SerperResponse {
  organic: SerperOrganicResult[];
}

// OpenAI structured output shapes
export interface ExtractedEntity {
  name: string;
  type: EntityType;
  count: number;
}

export interface ExtractionResult {
  article_index: number;
  entities: ExtractedEntity[];
}

export interface ExtractionBatchResponse {
  articles: ExtractionResult[];
}

export interface ClusterResult {
  name: string;
  description: string;
  entities: string[];
}

export interface ClusteringResponse {
  clusters: ClusterResult[];
}

// API request/response shapes
export interface AnalyzeRequest {
  keyword: string;
}

export interface AnalyzeResponse {
  search: Search;
}

export interface ExportGSheetRequest {
  search_id: string;
  email: string;
}

export interface ExportGSheetResponse {
  spreadsheet_url: string;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/types/index.ts
git commit -m "feat: add TypeScript type definitions for all domain models"
```

---

## Task 3: Supabase Schema Migration

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`

- [ ] **Step 1: Write the migration SQL**

```sql
-- supabase/migrations/001_initial_schema.sql

-- 1. Tables

create table public.searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  keyword text not null,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'failed')),
  created_at timestamptz not null default now()
);

create table public.serp_results (
  id uuid primary key default gen_random_uuid(),
  search_id uuid not null references public.searches(id) on delete cascade,
  rank integer not null,
  title text,
  url text,
  snippet text,
  content text,
  entity_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.entities (
  id uuid primary key default gen_random_uuid(),
  serp_result_id uuid not null references public.serp_results(id) on delete cascade,
  name text not null,
  entity_type text not null
    check (entity_type in (
      'telecom_brand', 'price', 'plan_feature',
      'contract_term', 'speed', 'data_limit', 'promotion'
    )),
  count integer not null default 1,
  created_at timestamptz not null default now()
);

create table public.entity_clusters (
  id uuid primary key default gen_random_uuid(),
  search_id uuid not null references public.searches(id) on delete cascade,
  cluster_name text not null,
  description text,
  entities jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Indexes

create index idx_searches_user_id on public.searches(user_id);
create index idx_searches_created_at on public.searches(created_at desc);
create index idx_serp_results_search_id on public.serp_results(search_id);
create index idx_entities_serp_result_id on public.entities(serp_result_id);
create index idx_entity_clusters_search_id on public.entity_clusters(search_id);

-- 3. Enable RLS

alter table public.searches enable row level security;
alter table public.serp_results enable row level security;
alter table public.entities enable row level security;
alter table public.entity_clusters enable row level security;

-- 4. RLS Policies

-- searches: users see only their own
create policy "Users can view own searches"
  on public.searches for select
  using (auth.uid() = user_id);

create policy "Users can insert own searches"
  on public.searches for insert
  with check (auth.uid() = user_id);

create policy "Users can update own searches"
  on public.searches for update
  using (auth.uid() = user_id);

create policy "Users can delete own searches"
  on public.searches for delete
  using (auth.uid() = user_id);

-- serp_results: access via search ownership
create policy "Users can view own serp_results"
  on public.serp_results for select
  using (
    exists (
      select 1 from public.searches
      where searches.id = serp_results.search_id
        and searches.user_id = auth.uid()
    )
  );

create policy "Users can insert own serp_results"
  on public.serp_results for insert
  with check (
    exists (
      select 1 from public.searches
      where searches.id = serp_results.search_id
        and searches.user_id = auth.uid()
    )
  );

-- entities: access via search ownership (through serp_results)
create policy "Users can view own entities"
  on public.entities for select
  using (
    exists (
      select 1 from public.serp_results
      join public.searches on searches.id = serp_results.search_id
      where serp_results.id = entities.serp_result_id
        and searches.user_id = auth.uid()
    )
  );

create policy "Users can insert own entities"
  on public.entities for insert
  with check (
    exists (
      select 1 from public.serp_results
      join public.searches on searches.id = serp_results.search_id
      where serp_results.id = entities.serp_result_id
        and searches.user_id = auth.uid()
    )
  );

-- entity_clusters: access via search ownership
create policy "Users can view own entity_clusters"
  on public.entity_clusters for select
  using (
    exists (
      select 1 from public.searches
      where searches.id = entity_clusters.search_id
        and searches.user_id = auth.uid()
    )
  );

create policy "Users can insert own entity_clusters"
  on public.entity_clusters for insert
  with check (
    exists (
      select 1 from public.searches
      where searches.id = entity_clusters.search_id
        and searches.user_id = auth.uid()
    )
  );
```

- [ ] **Step 2: Apply migration to Supabase**

Go to your Supabase project dashboard > SQL Editor > paste the entire SQL file > Run.

Alternatively, if you have the Supabase CLI installed:
```bash
npx supabase db push
```

- [ ] **Step 3: Commit**

```bash
git add supabase/
git commit -m "feat: add Supabase schema migration with RLS policies"
```

---

## Task 4: Supabase Client Libraries

**Files:**
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`

- [ ] **Step 1: Write browser client**

```typescript
// src/lib/supabase/client.ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 2: Write server client**

```typescript
// src/lib/supabase/server.ts
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from Server Component — ignore
          }
        },
      },
    }
  );
}

export function createServiceRoleClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/supabase/
git commit -m "feat: add Supabase browser and server client helpers"
```

---

## Task 5: Auth Middleware

**Files:**
- Create: `middleware.ts` (project root, Next.js convention)

- [ ] **Step 1: Write middleware**

```typescript
// middleware.ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && request.nextUrl.pathname.startsWith("/dashboard")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && (request.nextUrl.pathname === "/login" || request.nextUrl.pathname === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/signup"],
};
```

- [ ] **Step 2: Commit**

```bash
git add middleware.ts
git commit -m "feat: add auth middleware for protected routes"
```

---

## Task 6: Serper.dev Service

**Files:**
- Create: `src/lib/serper.ts`

- [ ] **Step 1: Write the Serper.dev wrapper**

```typescript
// src/lib/serper.ts
import type { SerperResponse } from "@/types";

export async function searchGoogle(keyword: string): Promise<SerperResponse> {
  const response = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": process.env.SERPER_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q: keyword,
      gl: "tw",
      hl: "zh-TW",
      num: 10,
    }),
  });

  if (!response.ok) {
    throw new Error(`Serper API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/serper.ts
git commit -m "feat: add Serper.dev API wrapper for Google search"
```

---

## Task 7: Web Scraper Service

**Files:**
- Create: `src/lib/scraper.ts`

- [ ] **Step 1: Write the scraper**

```typescript
// src/lib/scraper.ts
import axios from "axios";
import * as cheerio from "cheerio";

const MAX_CONTENT_LENGTH = 5000;
const SCRAPE_TIMEOUT_MS = 5000;

const REMOVE_SELECTORS = [
  "script", "style", "nav", "footer", "header",
  "iframe", "noscript", ".ad", ".ads", ".advertisement",
  ".sidebar", ".menu", ".navigation", ".comment", ".comments",
];

export async function scrapePage(url: string): Promise<string | null> {
  try {
    const { data: html } = await axios.get(url, {
      timeout: SCRAPE_TIMEOUT_MS,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7",
      },
      maxRedirects: 3,
      responseType: "text",
    });

    const $ = cheerio.load(html);

    REMOVE_SELECTORS.forEach((sel) => $(sel).remove());

    let text = "";
    const contentEl = $("article").first().length
      ? $("article").first()
      : $("main").first().length
        ? $("main").first()
        : $("body");

    text = contentEl
      .text()
      .replace(/\s+/g, " ")
      .trim();

    if (text.length > MAX_CONTENT_LENGTH) {
      text = text.slice(0, MAX_CONTENT_LENGTH);
    }

    return text.length > 100 ? text : null;
  } catch {
    return null;
  }
}

export async function scrapePages(
  urls: string[]
): Promise<(string | null)[]> {
  const results = await Promise.allSettled(
    urls.map((url) => scrapePage(url))
  );

  return results.map((r) => (r.status === "fulfilled" ? r.value : null));
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/scraper.ts
git commit -m "feat: add cheerio-based web scraper with parallel execution"
```

---

## Task 8: OpenAI NER & Clustering Service

**Files:**
- Create: `src/lib/openai.ts`

- [ ] **Step 1: Write entity extraction + clustering**

```typescript
// src/lib/openai.ts
import OpenAI from "openai";
import type {
  ExtractedEntity,
  ExtractionBatchResponse,
  ClusteringResponse,
  ClusterResult,
} from "@/types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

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

  const response = await openai.chat.completions.create({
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

  const response = await openai.chat.completions.create({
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
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/openai.ts
git commit -m "feat: add OpenAI entity extraction and clustering service"
```

---

## Task 9: Google Sheets Export Service

**Files:**
- Create: `src/lib/gsheet.ts`

- [ ] **Step 1: Write the Google Sheets export**

```typescript
// src/lib/gsheet.ts
import { google } from "googleapis";
import type { Search, SerpResult, Entity, EntityCluster } from "@/types";

function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!,
      private_key: process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
    },
    scopes: [
      "https://www.googleapis.com/auth/spreadsheets",
      "https://www.googleapis.com/auth/drive",
    ],
  });
}

export async function exportToGoogleSheet(
  search: Search,
  serpResults: SerpResult[],
  entities: Entity[],
  clusters: EntityCluster[],
  shareWithEmail: string
): Promise<string> {
  const auth = getAuth();
  const sheets = google.sheets({ version: "v4", auth });
  const drive = google.drive({ version: "v3", auth });

  // 1. Create spreadsheet
  const spreadsheet = await sheets.spreadsheets.create({
    requestBody: {
      properties: {
        title: `SEO Analysis: ${search.keyword} — ${new Date(search.created_at).toLocaleDateString("zh-TW")}`,
      },
      sheets: [
        { properties: { title: "SERP Results" } },
        { properties: { title: "Entity Details" } },
        { properties: { title: "Topic Clusters" } },
      ],
    },
  });

  const spreadsheetId = spreadsheet.data.spreadsheetId!;

  // 2. Write SERP Results sheet
  const serpRows: (string | number)[][] = [
    ["Rank", "Title", "URL", "Snippet", "Entity Count"],
    ...serpResults.map((r) => [r.rank, r.title, r.url, r.snippet, r.entity_count]),
  ];

  // 3. Write Entity Details sheet
  const entityRows: (string | number)[][] = [
    ["Article Rank", "Entity Name", "Entity Type", "Count"],
    ...entities.map((e) => {
      const result = serpResults.find((r) => r.id === e.serp_result_id);
      return [result?.rank ?? 0, e.name, e.entity_type, e.count];
    }),
  ];

  // 4. Write Topic Clusters sheet
  const clusterRows: (string | number)[][] = [
    ["Cluster Name", "Description", "Member Entities"],
    ...clusters.map((c) => [
      c.cluster_name,
      c.description ?? "",
      Array.isArray(c.entities)
        ? c.entities.map((e: any) => e.name ?? e).join(", ")
        : "",
    ]),
  ];

  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: "RAW",
      data: [
        { range: "SERP Results!A1", values: serpRows },
        { range: "Entity Details!A1", values: entityRows },
        { range: "Topic Clusters!A1", values: clusterRows },
      ],
    },
  });

  // 5. Share with user
  await drive.permissions.create({
    fileId: spreadsheetId,
    requestBody: {
      role: "writer",
      type: "user",
      emailAddress: shareWithEmail,
    },
  });

  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/gsheet.ts
git commit -m "feat: add Google Sheets export with 3-sheet layout"
```

---

## Task 10: Analyze API Route

**Files:**
- Create: `src/app/api/analyze/route.ts`

- [ ] **Step 1: Write the main analysis pipeline**

```typescript
// src/app/api/analyze/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { searchGoogle } from "@/lib/serper";
import { scrapePages } from "@/lib/scraper";
import { extractEntitiesBatch, clusterEntities } from "@/lib/openai";
import type { AnalyzeRequest, ExtractedEntity } from "@/types";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as AnalyzeRequest;
  const keyword = body.keyword?.trim();

  if (!keyword) {
    return NextResponse.json({ error: "Keyword is required" }, { status: 400 });
  }

  // 1. Create search record
  const { data: search, error: searchError } = await supabase
    .from("searches")
    .insert({ user_id: user.id, keyword, status: "processing" })
    .select()
    .single();

  if (searchError || !search) {
    return NextResponse.json({ error: "Failed to create search" }, { status: 500 });
  }

  try {
    // 2. Fetch SERP results
    const serperData = await searchGoogle(keyword);
    const organicResults = serperData.organic?.slice(0, 10) ?? [];

    // 3. Scrape all pages in parallel
    const urls = organicResults.map((r) => r.link);
    const scrapedContents = await scrapePages(urls);

    // 4. Insert SERP results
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

    // 5. Extract entities in batches of 3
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

    // 6. Insert entities and update entity_count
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

    // 7. Cluster entities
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

    // 8. Mark search as completed
    await supabase
      .from("searches")
      .update({ status: "completed" })
      .eq("id", search.id);

    // 9. Return full result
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

    const message = error instanceof Error ? error.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/analyze/
git commit -m "feat: add /api/analyze pipeline (SERP + scrape + NER + cluster)"
```

---

## Task 11: Searches API Routes

**Files:**
- Create: `src/app/api/searches/route.ts`
- Create: `src/app/api/searches/[id]/route.ts`

- [ ] **Step 1: Write GET /api/searches**

```typescript
// src/app/api/searches/route.ts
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
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ searches });
}
```

- [ ] **Step 2: Write GET/DELETE /api/searches/[id]**

```typescript
// src/app/api/searches/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: search, error } = await supabase
    .from("searches")
    .select(`
      *,
      serp_results (*, entities (*)),
      entity_clusters (*)
    `)
    .eq("id", id)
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
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase.from("searches").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/searches/
git commit -m "feat: add /api/searches list and detail/delete routes"
```

---

## Task 12: Google Sheets Export API Route

**Files:**
- Create: `src/app/api/export/gsheet/route.ts`

- [ ] **Step 1: Write the export route**

```typescript
// src/app/api/export/gsheet/route.ts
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
    const message = error instanceof Error ? error.message : "Export failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/export/
git commit -m "feat: add /api/export/gsheet route"
```

---

## Task 13: Root Layout + Landing Page

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Write root layout**

Replace the entire contents of `src/app/layout.tsx`:

```typescript
// src/app/layout.tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SEO Content Intelligence Engine",
  description: "Automated SEO competitor analysis with entity extraction and clustering",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-TW">
      <body className={inter.className}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
```

- [ ] **Step 2: Write landing page**

Replace the entire contents of `src/app/page.tsx`:

```typescript
// src/app/page.tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Search, BarChart3, Share2 } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="container mx-auto px-4 py-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">SEO Intelligence</h1>
        <div className="flex gap-3">
          <Link href="/login">
            <Button variant="ghost">登入</Button>
          </Link>
          <Link href="/signup">
            <Button>開始使用</Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-5xl font-bold tracking-tight mb-6">
          SEO 競爭對手分析引擎
        </h2>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          輸入任意關鍵字，自動分析 Google 前 10 名文章的 Entity 分布與主題分群，
          一鍵匯出 Google Sheets。
        </p>
        <Link href="/signup">
          <Button size="lg" className="text-lg px-8 py-6">
            免費開始分析
          </Button>
        </Link>

        <div className="grid md:grid-cols-3 gap-8 mt-20 text-left">
          <div className="p-6 rounded-lg border bg-white">
            <Search className="h-10 w-10 mb-4 text-blue-600" />
            <h3 className="text-lg font-semibold mb-2">SERP 即時擷取</h3>
            <p className="text-muted-foreground">
              透過 Serper.dev API 取得 Google 搜尋第一頁前 10 名結果，支援任意關鍵字。
            </p>
          </div>
          <div className="p-6 rounded-lg border bg-white">
            <BarChart3 className="h-10 w-10 mb-4 text-green-600" />
            <h3 className="text-lg font-semibold mb-2">Entity 智慧分析</h3>
            <p className="text-muted-foreground">
              運用 GPT-4o-mini 識別品牌、資費、方案特色等 Entity，並進行主題分群。
            </p>
          </div>
          <div className="p-6 rounded-lg border bg-white">
            <Share2 className="h-10 w-10 mb-4 text-purple-600" />
            <h3 className="text-lg font-semibold mb-2">一鍵匯出 GSheet</h3>
            <p className="text-muted-foreground">
              分析結果自動匯出至 Google Sheets，方便團隊協作與後續分析。
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/layout.tsx src/app/page.tsx
git commit -m "feat: add root layout and landing page"
```

---

## Task 14: Auth Pages (Login + Signup)

**Files:**
- Create: `src/app/login/page.tsx`
- Create: `src/app/signup/page.tsx`

- [ ] **Step 1: Write login page**

```typescript
// src/app/login/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">登入</CardTitle>
          <CardDescription>登入您的帳號以開始分析</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密碼</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "登入中..." : "登入"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            還沒有帳號？{" "}
            <Link href="/signup" className="text-blue-600 hover:underline">
              註冊
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: Write signup page**

```typescript
// src/app/signup/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">註冊</CardTitle>
          <CardDescription>建立帳號以使用 SEO 分析工具</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密碼</Label>
              <Input
                id="password"
                type="password"
                placeholder="至少 6 個字元"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "註冊中..." : "註冊"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            已有帳號？{" "}
            <Link href="/login" className="text-blue-600 hover:underline">
              登入
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/login/ src/app/signup/
git commit -m "feat: add login and signup pages with Supabase Auth"
```

---

## Task 15: Dashboard Page (Keyword Input + Search History)

**Files:**
- Create: `src/components/keyword-input.tsx`
- Create: `src/components/search-history.tsx`
- Create: `src/app/dashboard/layout.tsx`
- Create: `src/app/dashboard/page.tsx`

- [ ] **Step 1: Write KeywordInput component**

```typescript
// src/components/keyword-input.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export function KeywordInput() {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!keyword.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: keyword.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Analysis failed");
      }

      router.push(`/dashboard/${data.search.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex gap-3 max-w-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="輸入關鍵字，例如：4G 吃到飽"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="pl-10"
            disabled={loading}
          />
        </div>
        <Button type="submit" disabled={loading || !keyword.trim()}>
          {loading ? "分析中..." : "開始分析"}
        </Button>
      </form>
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}
```

- [ ] **Step 2: Write SearchHistory component**

```typescript
// src/components/search-history.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Search } from "@/types";

const statusMap: Record<
  string,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  pending: { label: "等待中", variant: "secondary" },
  processing: { label: "分析中", variant: "outline" },
  completed: { label: "完成", variant: "default" },
  failed: { label: "失敗", variant: "destructive" },
};

export function SearchHistory() {
  const [searches, setSearches] = useState<Search[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/searches")
      .then((res) => res.json())
      .then((data) => {
        setSearches(data.searches ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-muted-foreground">載入中...</p>;
  }

  if (searches.length === 0) {
    return (
      <p className="text-muted-foreground">
        尚無搜尋紀錄。輸入關鍵字開始您的第一次分析！
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>關鍵字</TableHead>
          <TableHead>狀態</TableHead>
          <TableHead>建立時間</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {searches.map((s) => {
          const status = statusMap[s.status] ?? statusMap.pending;
          return (
            <TableRow key={s.id}>
              <TableCell>
                <Link
                  href={`/dashboard/${s.id}`}
                  className="text-blue-600 hover:underline font-medium"
                >
                  {s.keyword}
                </Link>
              </TableCell>
              <TableCell>
                <Badge variant={status.variant}>{status.label}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {new Date(s.created_at).toLocaleString("zh-TW")}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
```

- [ ] **Step 3: Write dashboard layout**

```typescript
// src/app/dashboard/layout.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import type { User } from "@supabase/supabase-js";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.push("/login");
      } else {
        setUser(user);
      }
    });
  }, [router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1
            className="text-xl font-bold cursor-pointer"
            onClick={() => router.push("/dashboard")}
          >
            SEO Intelligence
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user.email}</span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              登出
            </Button>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
```

- [ ] **Step 4: Write dashboard page**

```typescript
// src/app/dashboard/page.tsx
import { KeywordInput } from "@/components/keyword-input";
import { SearchHistory } from "@/components/search-history";

export default function DashboardPage() {
  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-2xl font-bold mb-4">關鍵字分析</h2>
        <KeywordInput />
      </section>
      <section>
        <h2 className="text-2xl font-bold mb-4">搜尋紀錄</h2>
        <SearchHistory />
      </section>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/keyword-input.tsx src/components/search-history.tsx src/app/dashboard/
git commit -m "feat: add dashboard page with keyword input and search history"
```

---

## Task 16: Chart Components

**Files:**
- Create: `src/components/entity-bar-chart.tsx`
- Create: `src/components/entity-pie-chart.tsx`
- Create: `src/components/cluster-treemap.tsx`

- [ ] **Step 1: Write EntityBarChart**

```typescript
// src/components/entity-bar-chart.tsx
"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SerpResult } from "@/types";

interface Props {
  serpResults: SerpResult[];
}

export function EntityBarChart({ serpResults }: Props) {
  const data = serpResults.map((r) => ({
    name: `#${r.rank}`,
    entities: r.entity_count,
    title: r.title?.slice(0, 30) ?? "",
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>各文章 Entity 數量</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis type="category" dataKey="name" width={40} />
            <Tooltip
              formatter={(value: number) => [`${value} 個 Entity`, "數量"]}
              labelFormatter={(label: string) => {
                const item = data.find((d) => d.name === label);
                return item?.title ?? label;
              }}
            />
            <Bar dataKey="entities" fill="#3b82f6" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Write EntityPieChart**

```typescript
// src/components/entity-pie-chart.tsx
"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Entity } from "@/types";

const COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444",
  "#8b5cf6", "#ec4899", "#06b6d4",
];

const TYPE_LABELS: Record<string, string> = {
  telecom_brand: "電信品牌",
  price: "價格",
  plan_feature: "方案特色",
  contract_term: "合約條件",
  speed: "網路速度",
  data_limit: "流量限制",
  promotion: "促銷活動",
};

interface Props {
  entities: Entity[];
}

export function EntityPieChart({ entities }: Props) {
  const typeCounts = new Map<string, number>();
  for (const e of entities) {
    typeCounts.set(
      e.entity_type,
      (typeCounts.get(e.entity_type) ?? 0) + e.count
    );
  }

  const data = Array.from(typeCounts.entries()).map(([type, count]) => ({
    name: TYPE_LABELS[type] ?? type,
    value: count,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Entity 類型分布</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ name, percent }) =>
                `${name} ${(percent * 100).toFixed(0)}%`
              }
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 3: Write ClusterTreemap**

```typescript
// src/components/cluster-treemap.tsx
"use client";

import { Treemap, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EntityCluster } from "@/types";

const COLORS = [
  "#3b82f6", "#10b981", "#f59e0b",
  "#ef4444", "#8b5cf6", "#ec4899",
];

interface Props {
  clusters: EntityCluster[];
}

export function ClusterTreemap({ clusters }: Props) {
  const data = clusters.map((c, i) => ({
    name: c.cluster_name,
    size: Array.isArray(c.entities) ? c.entities.length : 1,
    fill: COLORS[i % COLORS.length],
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>主題分群</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <Treemap
            data={data}
            dataKey="size"
            aspectRatio={4 / 3}
            stroke="#fff"
            content={({ x, y, width, height, name, fill }: any) => (
              <g>
                <rect
                  x={x}
                  y={y}
                  width={width}
                  height={height}
                  fill={fill}
                  stroke="#fff"
                  strokeWidth={2}
                  rx={4}
                />
                {width > 60 && height > 30 && (
                  <text
                    x={x + width / 2}
                    y={y + height / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#fff"
                    fontSize={12}
                    fontWeight="bold"
                  >
                    {name}
                  </text>
                )}
              </g>
            )}
          />
        </ResponsiveContainer>
        <div className="mt-4 space-y-3">
          {clusters.map((c, i) => (
            <div key={c.id} className="flex items-start gap-3">
              <div
                className="w-4 h-4 rounded mt-0.5 shrink-0"
                style={{ backgroundColor: COLORS[i % COLORS.length] }}
              />
              <div>
                <p className="font-medium">{c.cluster_name}</p>
                <p className="text-sm text-muted-foreground">
                  {c.description}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {Array.isArray(c.entities)
                    ? c.entities
                        .map((e: any) => e.name ?? e)
                        .join("、")
                    : ""}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/entity-bar-chart.tsx src/components/entity-pie-chart.tsx src/components/cluster-treemap.tsx
git commit -m "feat: add entity bar chart, pie chart, and cluster treemap"
```

---

## Task 17: SERP Table Component

**Files:**
- Create: `src/components/serp-table.tsx`

- [ ] **Step 1: Write the SERP results table**

```typescript
// src/components/serp-table.tsx
"use client";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SerpResult } from "@/types";

const TYPE_LABELS: Record<string, string> = {
  telecom_brand: "電信品牌",
  price: "價格",
  plan_feature: "方案特色",
  contract_term: "合約條件",
  speed: "網路速度",
  data_limit: "流量限制",
  promotion: "促銷活動",
};

interface Props {
  serpResults: SerpResult[];
}

export function SerpTable({ serpResults }: Props) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">排名</TableHead>
          <TableHead>標題</TableHead>
          <TableHead className="w-32">Entity 數量</TableHead>
          <TableHead>主要 Entity</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {serpResults.map((result) => {
          const topEntities = (result.entities ?? [])
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

          return (
            <TableRow key={result.id}>
              <TableCell className="font-bold text-lg">
                #{result.rank}
              </TableCell>
              <TableCell>
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline font-medium"
                >
                  {result.title}
                </a>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                  {result.snippet}
                </p>
              </TableCell>
              <TableCell className="font-semibold text-center">
                {result.entity_count}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {topEntities.map((entity, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      {entity.name}
                      <span className="ml-1 opacity-60">
                        ({TYPE_LABELS[entity.entity_type] ?? entity.entity_type})
                      </span>
                    </Badge>
                  ))}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/serp-table.tsx
git commit -m "feat: add SERP results table component"
```

---

## Task 18: Analysis Result Page

**Files:**
- Create: `src/app/dashboard/[id]/page.tsx`

- [ ] **Step 1: Write the analysis result page**

```typescript
// src/app/dashboard/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SerpTable } from "@/components/serp-table";
import { EntityBarChart } from "@/components/entity-bar-chart";
import { EntityPieChart } from "@/components/entity-pie-chart";
import { ClusterTreemap } from "@/components/cluster-treemap";
import { createClient } from "@/lib/supabase/client";
import type { Search, Entity } from "@/types";
import { ArrowLeft, FileSpreadsheet, Trash2 } from "lucide-react";

export default function AnalysisResultPage() {
  const params = useParams();
  const router = useRouter();
  const [search, setSearch] = useState<Search | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportUrl, setExportUrl] = useState("");

  useEffect(() => {
    fetch(`/api/searches/${params.id}`)
      .then((res) => res.json())
      .then((data) => {
        setSearch(data.search ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [params.id]);

  async function handleExport() {
    if (!search) return;
    setExporting(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    try {
      const res = await fetch("/api/export/gsheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          search_id: search.id,
          email: user?.email ?? "",
        }),
      });

      const data = await res.json();

      if (res.ok && data.spreadsheet_url) {
        setExportUrl(data.spreadsheet_url);
      }
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete() {
    if (!search || !confirm("確定要刪除此分析結果嗎？")) return;

    await fetch(`/api/searches/${search.id}`, { method: "DELETE" });
    router.push("/dashboard");
    router.refresh();
  }

  if (loading) {
    return <p className="text-muted-foreground">載入中...</p>;
  }

  if (!search) {
    return <p className="text-red-600">找不到此分析結果</p>;
  }

  const serpResults = search.serp_results ?? [];
  const allEntities: Entity[] = serpResults.flatMap((r) => r.entities ?? []);
  const clusters = search.entity_clusters ?? [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard")}
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            返回
          </Button>
          <h2 className="text-2xl font-bold">
            「{search.keyword}」分析結果
          </h2>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={exporting}
          >
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            {exporting ? "匯出中..." : "匯出 Google Sheets"}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      </div>

      {exportUrl && (
        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
          <a
            href={exportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-green-700 hover:underline"
          >
            Google Sheets 已建立 — 點此開啟
          </a>
        </div>
      )}

      <section>
        <h3 className="text-xl font-semibold mb-4">SERP 前 10 名結果</h3>
        <SerpTable serpResults={serpResults} />
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        <EntityBarChart serpResults={serpResults} />
        <EntityPieChart entities={allEntities} />
      </div>

      {clusters.length > 0 && (
        <section>
          <ClusterTreemap clusters={clusters} />
        </section>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/dashboard/[id]/
git commit -m "feat: add analysis result page with charts and export"
```

---

## Task 19: Apps Script Companion

**Files:**
- Create: `apps-script/Code.js`

- [ ] **Step 1: Write the Apps Script**

```javascript
// apps-script/Code.js

/**
 * SEO Content Intelligence Engine — Google Apps Script Companion
 *
 * Setup:
 * 1. Open a Google Sheet
 * 2. Extensions > Apps Script
 * 3. Paste this code
 * 4. Set BACKEND_URL in Script Properties to your Vercel deployment URL
 * 5. Run onOpen() to add the menu
 */

var BACKEND_URL_KEY = "BACKEND_URL";

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("SEO 分析")
    .addItem("分析關鍵字", "analyzeKeyword")
    .addToUi();
}

function analyzeKeyword() {
  var ui = SpreadsheetApp.getUi();
  var result = ui.prompt(
    "SEO Entity 分析",
    "請輸入要分析的關鍵字：",
    ui.ButtonSet.OK_CANCEL
  );

  if (result.getSelectedButton() !== ui.Button.OK) return;

  var keyword = result.getResponseText().trim();
  if (!keyword) {
    ui.alert("請輸入有效的關鍵字");
    return;
  }

  var backendUrl = PropertiesService.getScriptProperties().getProperty(
    BACKEND_URL_KEY
  );
  if (!backendUrl) {
    ui.alert("請在 Script Properties 中設定 BACKEND_URL");
    return;
  }

  try {
    ui.alert("分析中，請稍候... 這可能需要 30-60 秒。");

    var response = UrlFetchApp.fetch(backendUrl + "/api/analyze", {
      method: "POST",
      contentType: "application/json",
      payload: JSON.stringify({ keyword: keyword }),
      muteHttpExceptions: true,
    });

    var data = JSON.parse(response.getContentText());

    if (response.getResponseCode() !== 200) {
      ui.alert("分析失敗: " + (data.error || "Unknown error"));
      return;
    }

    writeResultsToSheet(data.search);
    ui.alert("分析完成！結果已寫入工作表。");
  } catch (e) {
    ui.alert("錯誤: " + e.message);
  }
}

function writeResultsToSheet(search) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // SERP Results sheet
  var serpSheet = ss.getSheetByName("SERP Results");
  if (!serpSheet) serpSheet = ss.insertSheet("SERP Results");
  serpSheet.clear();

  serpSheet.appendRow(["排名", "標題", "網址", "摘要", "Entity 數量"]);

  var serpResults = search.serp_results || [];
  serpResults.forEach(function (r) {
    serpSheet.appendRow([r.rank, r.title, r.url, r.snippet, r.entity_count]);
  });

  // Entity Details sheet
  var entitySheet = ss.getSheetByName("Entity Details");
  if (!entitySheet) entitySheet = ss.insertSheet("Entity Details");
  entitySheet.clear();

  entitySheet.appendRow([
    "文章排名",
    "Entity 名稱",
    "Entity 類型",
    "出現次數",
  ]);

  serpResults.forEach(function (r) {
    (r.entities || []).forEach(function (e) {
      entitySheet.appendRow([r.rank, e.name, e.entity_type, e.count]);
    });
  });

  // Clusters sheet
  var clusterSheet = ss.getSheetByName("Topic Clusters");
  if (!clusterSheet) clusterSheet = ss.insertSheet("Topic Clusters");
  clusterSheet.clear();

  clusterSheet.appendRow(["群組名稱", "描述", "包含 Entity"]);

  (search.entity_clusters || []).forEach(function (c) {
    var entityNames = (c.entities || [])
      .map(function (e) {
        return typeof e === "string" ? e : e.name || "";
      })
      .join(", ");
    clusterSheet.appendRow([c.cluster_name, c.description, entityNames]);
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add apps-script/
git commit -m "feat: add Google Apps Script companion for in-sheet analysis"
```

---

## Task 20: Vercel Deployment Config

**Files:**
- Create: `vercel.json`
- Modify: `next.config.ts`

- [ ] **Step 1: Write vercel.json**

```json
{
  "framework": "nextjs",
  "functions": {
    "src/app/api/analyze/route.ts": {
      "maxDuration": 60
    }
  }
}
```

- [ ] **Step 2: Update next.config.ts**

Replace `next.config.ts` contents:

```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["cheerio"],
};

export default nextConfig;
```

- [ ] **Step 3: Verify the build compiles**

```bash
npm run build
```

Fix any TypeScript errors. The build should complete without errors.

- [ ] **Step 4: Commit**

```bash
git add vercel.json next.config.ts
git commit -m "feat: add Vercel deployment config with 60s function timeout"
```

---

## Task 21: Final Integration Test

- [ ] **Step 1: Create .env.local with real API keys**

Copy `.env.example` to `.env.local` and fill in all keys:
- `SERPER_API_KEY` from https://serper.dev (free tier: 2,500 queries)
- `OPENAI_API_KEY` from https://platform.openai.com/api-keys
- `NEXT_PUBLIC_SUPABASE_URL` from Supabase project settings
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Supabase project settings
- `SUPABASE_SERVICE_ROLE_KEY` from Supabase project settings
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` from Google Cloud console
- `GOOGLE_PRIVATE_KEY` from service account JSON key file

- [ ] **Step 2: Run the Supabase migration**

Go to Supabase dashboard > SQL Editor > paste `supabase/migrations/001_initial_schema.sql` > Run.

- [ ] **Step 3: Start the dev server and test**

```bash
npm run dev
```

Test the following flow:
1. Open http://localhost:3000 — landing page loads
2. Click "開始使用" — redirected to /signup
3. Create account with email + password
4. Redirected to /dashboard
5. Enter "4G 吃到飽" and click "開始分析"
6. Wait ~20-30s for pipeline to complete
7. Redirected to result page with SERP table, charts, and clusters
8. Click "匯出 Google Sheets" — spreadsheet link appears
9. Log out — redirected to /login
10. Log back in — search history shows previous analysis

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: final integration — all features working"
```
