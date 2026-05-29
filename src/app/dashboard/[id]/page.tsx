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
