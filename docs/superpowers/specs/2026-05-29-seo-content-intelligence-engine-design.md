# SEO Content Intelligence Engine — Design Spec

**Date**: 2026-05-29
**Status**: Approved

## Overview

An automated SEO competitor analysis tool that takes any keyword, fetches Google's top 10 results via SERP API, scrapes each page, extracts named entities using an LLM, clusters entities by topic, stores everything in Supabase, and exports to Google Sheets. Deployed on Vercel with Supabase Auth for login.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14+ (App Router), TypeScript, shadcn/ui, Tailwind CSS, Recharts |
| Backend | Next.js Route Handlers (serverless on Vercel) |
| SERP | Serper.dev REST API |
| Scraping | axios + cheerio (server-side) |
| NER / Clustering | OpenAI GPT-4o-mini (structured JSON output) |
| Database | Supabase PostgreSQL |
| Auth | Supabase Auth (email/password) |
| Google Sheets | googleapis SDK (Sheets API v4) |
| Deployment | Vercel (frontend + API) + Supabase (DB + Auth) |

## Architecture & Data Flow

```
User Browser
    |
    +-- /login, /signup --> Supabase Auth (email/password)
    |
    +-- /dashboard --> Enter keyword (e.g. "4G 吃到飽")
         |
         v
    POST /api/analyze  { keyword }
         |
         +-- 1. Call Serper.dev API --> Top 10 organic results (title, url, snippet)
         |
         +-- 2. Parallel scrape 10 URLs --> cheerio extracts main content text
         |
         +-- 3. Batch GPT-4o-mini calls --> Extract entities as structured JSON
         |      (brand names, prices, plan features, contract terms, etc.)
         |
         +-- 4. Single GPT-4o-mini call --> Cluster all entities into topic groups
         |
         +-- 5. Save to Supabase (searches, serp_results, entities, clusters)
         |
         +-- 6. Return full analysis to frontend
              |
              v
    Dashboard renders:
      - Top 10 results table with entity counts per article
      - Entity frequency bar chart
      - Entity type distribution pie chart
      - Topic cluster treemap/bubble chart
      - "Export to Google Sheets" button
         |
         v
    POST /api/export/gsheet --> googleapis writes data + creates spreadsheet
```

### Timeout Mitigation

Vercel hobby plan has a 60s function timeout. Strategy:
- Parallel scraping with `Promise.allSettled` (all 10 pages at once)
- Batch entity extraction: send 2-3 articles per LLM call to reduce round trips
- 5s timeout per scrape request; skip failures gracefully
- Total expected time: ~15-25s (well within limits)

## Database Schema

### `searches`

| Column | Type | Constraints |
|--------|------|------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| user_id | UUID | FK -> auth.users(id) |
| keyword | TEXT | NOT NULL |
| status | TEXT | DEFAULT 'pending' (pending/processing/completed/failed) |
| created_at | TIMESTAMPTZ | DEFAULT now() |

### `serp_results`

| Column | Type | Constraints |
|--------|------|------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| search_id | UUID | FK -> searches(id) ON DELETE CASCADE |
| rank | INTEGER | NOT NULL (1-10) |
| title | TEXT | |
| url | TEXT | |
| snippet | TEXT | |
| content | TEXT | Scraped body text, truncated ~5000 chars |
| entity_count | INTEGER | DEFAULT 0 |
| created_at | TIMESTAMPTZ | DEFAULT now() |

### `entities`

| Column | Type | Constraints |
|--------|------|------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| serp_result_id | UUID | FK -> serp_results(id) ON DELETE CASCADE |
| name | TEXT | NOT NULL |
| entity_type | TEXT | NOT NULL |
| count | INTEGER | DEFAULT 1 |
| created_at | TIMESTAMPTZ | DEFAULT now() |

**Entity types**: telecom_brand, price, plan_feature, contract_term, speed, data_limit, promotion

### `entity_clusters`

| Column | Type | Constraints |
|--------|------|------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| search_id | UUID | FK -> searches(id) ON DELETE CASCADE |
| cluster_name | TEXT | NOT NULL |
| description | TEXT | |
| entities | JSONB | NOT NULL |
| created_at | TIMESTAMPTZ | DEFAULT now() |

### Row Level Security

All tables have RLS enabled. Users can only access their own data:
- `searches`: `auth.uid() = user_id`
- `serp_results`: via join to searches where `auth.uid() = searches.user_id`
- `entities`: via join through serp_results -> searches
- `entity_clusters`: via join to searches where `auth.uid() = searches.user_id`

## API Routes

| Route | Method | Auth | Purpose |
|-------|--------|------|---------|
| `/api/analyze` | POST | Required | Full pipeline: SERP -> scrape -> NER -> cluster -> save |
| `/api/searches` | GET | Required | List user's past searches |
| `/api/searches/[id]` | GET | Required | Full search detail with results, entities, clusters |
| `/api/searches/[id]` | DELETE | Required | Delete a search and all cascaded data |
| `/api/export/gsheet` | POST | Required | Export search results to a new Google Spreadsheet |

Auth is verified server-side using the Supabase service role key + the user's JWT from the request cookie/header.

## Frontend Pages

| Route | Page | Components |
|-------|------|-----------|
| `/` | Landing | Hero section, feature highlights, login/signup CTA |
| `/login` | Login | Email/password form, link to signup |
| `/signup` | Signup | Registration form, link to login |
| `/dashboard` | Dashboard | Keyword input form, search history table |
| `/dashboard/[id]` | Analysis Result | SERP table, entity bar chart, entity type pie chart, cluster treemap, export button |

### Protected Routes

All `/dashboard/*` routes require authentication. Middleware redirects unauthenticated users to `/login`.

## NLP Pipeline Details

### Entity Extraction (per batch of 2-3 articles)

System: SEO entity extraction specialist for Traditional Chinese telecom content.

Extracts entities classified as: telecom_brand, price, plan_feature, contract_term, speed, data_limit, promotion. Counts occurrences per entity per article.

Returns structured JSON with article index and entity arrays.

### Clustering (single call with aggregated entities)

Groups all extracted entities into 3-6 meaningful topic clusters representing distinct SEO content angles.

Returns structured JSON with cluster name, description, and member entities.

## Google Sheets Export

Creates a new Google Spreadsheet with 3 sheets:

1. **SERP Results**: rank, title, url, snippet, entity_count
2. **Entity Details**: article_rank, entity_name, entity_type, count
3. **Topic Clusters**: cluster_name, description, member_entities

Uses a Google Service Account for API access. The spreadsheet is shared with the user's email.

## Environment Variables

```
SERPER_API_KEY=
OPENAI_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Project Structure

```
SEO-Content-Intelligence-Engine/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                  # Landing page
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   ├── dashboard/
│   │   │   ├── page.tsx              # Dashboard with keyword input
│   │   │   └── [id]/page.tsx         # Analysis result view
│   │   └── api/
│   │       ├── analyze/route.ts
│   │       ├── searches/
│   │       │   ├── route.ts
│   │       │   └── [id]/route.ts
│   │       └── export/
│   │           └── gsheet/route.ts
│   ├── components/
│   │   ├── ui/                       # shadcn/ui
│   │   ├── keyword-input.tsx
│   │   ├── serp-table.tsx
│   │   ├── entity-bar-chart.tsx
│   │   ├── entity-pie-chart.tsx
│   │   ├── cluster-treemap.tsx
│   │   └── search-history.tsx
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   ├── server.ts
│   │   │   └── middleware.ts
│   │   ├── serper.ts
│   │   ├── scraper.ts
│   │   ├── openai.ts
│   │   └── gsheet.ts
│   └── types/
│       └── index.ts
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── apps-script/
│   └── Code.js
├── .env.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── vercel.json
```

## Non-Goals

- Real-time collaborative analysis
- Scheduled/recurring keyword monitoring
- PDF report generation
- Multi-language support beyond Traditional Chinese
- Competitor tracking over time
- SEO score or ranking predictions
