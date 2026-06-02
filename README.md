<a id="readme-top"></a>

<!-- PROJECT LOGO & TITLE -->
<div align="center">
  <h1>SEO Content Intelligence Engine</h1>

  <!-- Animated Header -->
  <img src="https://balaboom123-capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=180&section=header&text=SEO%20Content%20Intelligence%20Engine&fontSize=32&fontColor=fff&animation=twinkling&fontAlignY=32&desc=AI-Powered%20SERP%20Analysis%20%E2%80%A2%20Entity%20Extraction%20%E2%80%A2%20Topic%20Clustering&descAlignY=52&descSize=16" alt="SEO Content Intelligence Engine – AI-Powered SERP Analysis"/>

  <p>
    Analyze Google's top-ranking pages for any keyword, extract recurring entities with AI, cluster them into SEO-friendly topic groups, and export the full dataset to Google Sheets.
  </p>

  <a href="https://github.com/balaboom123/SEO-Content-Intelligence-Engine/issues">Report Bug</a>
  &middot;
  <a href="https://github.com/balaboom123/SEO-Content-Intelligence-Engine/issues">Request Feature</a>
</div>

<br />

![Landing page](./docs/image/home.png)

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#about-the-project">About The Project</a></li>
    <li><a href="#how-it-works">How It Works</a></li>
    <li><a href="#screenshots">Screenshots</a></li>
    <li><a href="#built-with">Built With</a></li>
    <li><a href="#repository-layout">Repository Layout</a></li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#environment-variables">Environment Variables</a></li>
        <li><a href="#installation">Installation</a></li>
      </ul>
    </li>
    <li><a href="#api-endpoints">API Endpoints</a></li>
    <li><a href="#database-schema">Database Schema</a></li>
    <li><a href="#current-scope">Current Scope</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#license">License</a></li>
  </ol>
</details>

---

## About The Project

SEO Content Intelligence Engine is a full-stack keyword analysis tool that automates competitive SERP research. Instead of manually reviewing the top-ranking pages for a keyword, this app does it for you — scraping, extracting structured entities, grouping them into topic clusters, and presenting the results in an interactive dashboard.

**Key features:**

- **Top 10 SERP analysis** — pulls Google organic results via Serper.dev and scrapes each page
- **AI entity extraction** — OpenAI identifies repeated entities (brands, prices, features, promotions, etc.)
- **Topic clustering** — entities are grouped into SEO-relevant topic angles with color-coded visualizations
- **Bilingual UI** — locale-aware routing with English (`/en`) and Traditional Chinese (`/zh`)
- **Auth & isolation** — Supabase Auth with email confirmation; per-user data isolation via RLS
- **Google Sheets export** — one-click export to a spreadsheet shared with your account
- **Security hardened** — SSRF-aware scraping, Zod validation, burst / daily / global API limits

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## How It Works

```
Keyword ──▶ Serper.dev ──▶ Scrape top 10 pages ──▶ OpenAI entity extraction
                                                         │
                                                         ▼
Google Sheet ◀── Export ◀── Dashboard ◀── Supabase ◀── Topic clustering
```

1. **Enter a keyword** — submit a search query from the dashboard.
2. **SERP collection** — the backend fetches the top 10 Google organic results via Serper.dev.
3. **Page scraping** — each ranking page is scraped and cleaned for LLM processing.
4. **Entity extraction** — OpenAI identifies repeated entities across all results.
5. **Topic clustering** — extracted entities are grouped into SEO-relevant topic clusters.
6. **Storage & visualization** — results are persisted in Supabase and rendered with interactive charts.
7. **Export** — one-click export to a Google Sheet shared with your account.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Screenshots

### Dashboard — keyword input and search history

![Dashboard](./docs/image/analysis-history.png)

### Analysis results — top 10 SERP results with entity counts

![SERP results](./docs/image/analyzed-result.png)

### Entity type distribution

![Entity charts](./docs/image/entity-type.png)

### Topic clusters

![Clusters](./docs/image/entity-clusters.png)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Built With

| Layer | Technology |
|-------|-----------|
| Framework | [![Next.js][nextjs-badge]][nextjs-url] Next.js 16 (App Router) |
| Frontend | [![React][react-badge]][react-url] React 19 &middot; Tailwind CSS 4 &middot; shadcn/ui &middot; Recharts |
| Auth & Database | [![Supabase][supabase-badge]][supabase-url] Supabase (Auth + Postgres + RLS) |
| AI | [![OpenAI][openai-badge]][openai-url] OpenAI API (gpt-5.4-mini) |
| SERP Data | Serper.dev |
| Export | Google Sheets API + Drive API |
| Scraping | Axios + Cheerio |
| Validation | Zod |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Repository Layout

```
src/
  app/
    api/
      analyze/              keyword analysis pipeline
      export/gsheet/        Google Sheets export
      searches/             search history and detail endpoints
    [locale]/
      dashboard/            analysis workspace and result pages
      login/ signup/        auth screens
  components/               dashboard UI, charts, tables, forms
  i18n/                     locale helpers and UI copy
  lib/
    gsheet.ts               Google Sheets export
    openai.ts               entity extraction and clustering
    scraper.ts              HTML fetching and content cleanup
    serper.ts               Google SERP lookup
    supabase/               client/server Supabase helpers
    rate-limit.ts           in-memory request throttling
    validation.ts           Zod schemas
supabase/
  migrations/               database schema and RLS policies
apps-script/
  Code.js                   optional Google Apps Script companion
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project
- API keys for [Serper.dev](https://serper.dev) and [OpenAI](https://platform.openai.com)
- A Google Cloud service account with Sheets & Drive access (for export)

### Environment Variables

Create `.env.local` in the project root:

```bash
SERPER_API_KEY=
OPENAI_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Note:** `GOOGLE_PRIVATE_KEY` must preserve newline characters. The app converts escaped `\n` sequences back into real newlines.

### Installation

1. **Set up Supabase** — create a project, apply the SQL files in `supabase/migrations/`, enable email auth, and configure redirect URLs.

2. **Clone and install:**

   ```bash
   git clone https://github.com/balaboom123/SEO-Content-Intelligence-Engine.git
   cd SEO-Content-Intelligence-Engine
   npm install
   ```

3. **Run the dev server:**

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000). The root route redirects to the default locale.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/analyze` | Run a new keyword analysis (auth + email verification required) |
| `GET` | `/api/searches` | List current user's search history |
| `GET` | `/api/searches/:id` | Get one analysis with SERP results, entities, and clusters |
| `DELETE` | `/api/searches/:id` | Delete one saved analysis |
| `POST` | `/api/export/gsheet` | Export an analysis to Google Sheets |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Database Schema

| Table | Description |
|-------|-------------|
| `searches` | Analysis jobs owned by a user |
| `serp_results` | Ranked Google results per search |
| `entities` | Extracted entities attached to a SERP result |
| `entity_clusters` | Grouped topic angles attached to a search |

All tables are protected by Row Level Security (RLS) policies scoping access to the owning user.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Current Scope

The analysis pipeline is currently tuned for **Taiwan SERPs and Traditional Chinese telecom content**:

- Serper requests target `gl: "tw"`, `hl: "zh-TW"`
- The entity extraction prompt is specialized for telecom plan analysis
- The UI supports English and Chinese, but the analysis logic is not yet generalized for all industries

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Roadmap

- [ ] Generalize entity extraction for any industry
- [ ] Support additional SERP regions and languages
- [ ] Add automated test suite
- [ ] Persistent rate limiting (replace in-memory store)
- [ ] Historical trend tracking across repeated keyword analyses

See the [open issues](https://github.com/balaboom123/SEO-Content-Intelligence-Engine/issues) for a full list of proposed features and known issues.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Contributing

Contributions are welcome! If you have a suggestion:

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## License

Distributed under the MIT License. See [LICENSE](./LICENSE) for more information.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- MARKDOWN LINKS & IMAGES -->
[contributors-shield]: https://img.shields.io/github/contributors/balaboom123/SEO-Content-Intelligence-Engine.svg?style=for-the-badge
[contributors-url]: https://github.com/balaboom123/SEO-Content-Intelligence-Engine/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/balaboom123/SEO-Content-Intelligence-Engine.svg?style=for-the-badge
[forks-url]: https://github.com/balaboom123/SEO-Content-Intelligence-Engine/network/members
[stars-shield]: https://img.shields.io/github/stars/balaboom123/SEO-Content-Intelligence-Engine.svg?style=for-the-badge
[stars-url]: https://github.com/balaboom123/SEO-Content-Intelligence-Engine/stargazers
[issues-shield]: https://img.shields.io/github/issues/balaboom123/SEO-Content-Intelligence-Engine.svg?style=for-the-badge
[issues-url]: https://github.com/balaboom123/SEO-Content-Intelligence-Engine/issues
[license-shield]: https://img.shields.io/github/license/balaboom123/SEO-Content-Intelligence-Engine.svg?style=for-the-badge
[license-url]: https://github.com/balaboom123/SEO-Content-Intelligence-Engine/blob/main/LICENSE

[nextjs-badge]: https://img.shields.io/badge/Next.js-000000?style=flat&logo=nextdotjs&logoColor=white
[nextjs-url]: https://nextjs.org/
[react-badge]: https://img.shields.io/badge/React-61DAFB?style=flat&logo=react&logoColor=black
[react-url]: https://react.dev/
[supabase-badge]: https://img.shields.io/badge/Supabase-3FCF8E?style=flat&logo=supabase&logoColor=white
[supabase-url]: https://supabase.com/
[openai-badge]: https://img.shields.io/badge/OpenAI-412991?style=flat&logo=openai&logoColor=white
[openai-url]: https://openai.com/
