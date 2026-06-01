import { z } from "zod/v4";

export const AnalyzeRequestSchema = z.object({
  keyword: z.string().trim().min(1, "Keyword is required").max(200, "Keyword too long (max 200 characters)"),
});

export const ExportGSheetRequestSchema = z.object({
  search_id: z.uuid("Invalid search_id format"),
});

export const SearchIdParamSchema = z.uuid("Invalid search ID format");
