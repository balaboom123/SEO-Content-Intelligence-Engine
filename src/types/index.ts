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

export interface SerperOrganicResult {
  title: string;
  link: string;
  snippet: string;
  position: number;
}

export interface SerperResponse {
  organic: SerperOrganicResult[];
}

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
