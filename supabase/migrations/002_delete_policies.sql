create policy "Users can delete own serp_results"
  on public.serp_results for delete
  using (exists (
    select 1 from public.searches
    where searches.id = serp_results.search_id
    and searches.user_id = auth.uid()
  ));

create policy "Users can delete own entities"
  on public.entities for delete
  using (exists (
    select 1 from public.serp_results
    join public.searches on searches.id = serp_results.search_id
    where serp_results.id = entities.serp_result_id
    and searches.user_id = auth.uid()
  ));

create policy "Users can delete own entity_clusters"
  on public.entity_clusters for delete
  using (exists (
    select 1 from public.searches
    where searches.id = entity_clusters.search_id
    and searches.user_id = auth.uid()
  ));
