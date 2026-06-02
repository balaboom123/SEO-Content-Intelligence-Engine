"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileSpreadsheet, Trash2 } from "lucide-react";

import { ClusterTreemap } from "@/components/cluster-treemap";
import { EntityBarChart } from "@/components/entity-bar-chart";
import { EntityPieChart } from "@/components/entity-pie-chart";
import { SerpTable } from "@/components/serp-table";
import { Button } from "@/components/ui/button";
import { getCopy } from "@/i18n/copy";
import { normalizeLocale } from "@/i18n/locale";
import type { Entity, Search } from "@/types";

export default function AnalysisResultPage() {
  const params = useParams<{ locale: string; id: string }>();
  const locale = normalizeLocale(params.locale);
  const copy = getCopy(locale);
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

    try {
      const res = await fetch("/api/export/gsheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          search_id: search.id,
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
    if (!search || !confirm(copy.dashboard.deleteConfirm)) return;

    await fetch(`/api/searches/${search.id}`, { method: "DELETE" });
    router.push(`/${locale}/dashboard`);
    router.refresh();
  }

  if (loading) {
    return <p className="text-muted-foreground">{copy.common.loading}</p>;
  }

  if (!search) {
    return <p className="text-red-600">{copy.dashboard.resultMissing}</p>;
  }

  const serpResults = search.serp_results ?? [];
  const allEntities: Entity[] = serpResults.flatMap((result) => result.entities ?? []);
  const clusters = search.entity_clusters ?? [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/${locale}/dashboard`)}
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            {copy.common.back}
          </Button>
          <h2 className="text-2xl font-bold">
            {copy.dashboard.resultTitle.replace("{keyword}", search.keyword)}
          </h2>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {exporting ? copy.dashboard.exporting : copy.dashboard.export}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      </div>

      {exportUrl && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <a
            href={exportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-green-700 hover:underline"
          >
            {copy.dashboard.exportReady}
          </a>
        </div>
      )}

      <section>
        <h3 className="mb-4 text-xl font-semibold">{copy.dashboard.serpSection}</h3>
        <SerpTable serpResults={serpResults} locale={locale} />
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <EntityBarChart serpResults={serpResults} locale={locale} />
        <EntityPieChart entities={allEntities} locale={locale} />
      </div>

      {clusters.length > 0 && (
        <section>
          <ClusterTreemap clusters={clusters} locale={locale} />
        </section>
      )}
    </div>
  );
}
