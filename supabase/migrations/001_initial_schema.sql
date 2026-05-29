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

create index idx_searches_user_id on public.searches(user_id);
create index idx_searches_created_at on public.searches(created_at desc);
create index idx_serp_results_search_id on public.serp_results(search_id);
create index idx_entities_serp_result_id on public.entities(serp_result_id);
create index idx_entity_clusters_search_id on public.entity_clusters(search_id);

alter table public.searches enable row level security;
alter table public.serp_results enable row level security;
alter table public.entities enable row level security;
alter table public.entity_clusters enable row level security;

create policy "Users can view own searches"
  on public.searches for select using (auth.uid() = user_id);
create policy "Users can insert own searches"
  on public.searches for insert with check (auth.uid() = user_id);
create policy "Users can update own searches"
  on public.searches for update using (auth.uid() = user_id);
create policy "Users can delete own searches"
  on public.searches for delete using (auth.uid() = user_id);

create policy "Users can view own serp_results"
  on public.serp_results for select
  using (exists (select 1 from public.searches where searches.id = serp_results.search_id and searches.user_id = auth.uid()));
create policy "Users can insert own serp_results"
  on public.serp_results for insert
  with check (exists (select 1 from public.searches where searches.id = serp_results.search_id and searches.user_id = auth.uid()));

create policy "Users can view own entities"
  on public.entities for select
  using (exists (select 1 from public.serp_results join public.searches on searches.id = serp_results.search_id where serp_results.id = entities.serp_result_id and searches.user_id = auth.uid()));
create policy "Users can insert own entities"
  on public.entities for insert
  with check (exists (select 1 from public.serp_results join public.searches on searches.id = serp_results.search_id where serp_results.id = entities.serp_result_id and searches.user_id = auth.uid()));

create policy "Users can view own entity_clusters"
  on public.entity_clusters for select
  using (exists (select 1 from public.searches where searches.id = entity_clusters.search_id and searches.user_id = auth.uid()));
create policy "Users can insert own entity_clusters"
  on public.entity_clusters for insert
  with check (exists (select 1 from public.searches where searches.id = entity_clusters.search_id and searches.user_id = auth.uid()));
