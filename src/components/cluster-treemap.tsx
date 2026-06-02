"use client";

import { ResponsiveContainer, Treemap } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCopy } from "@/i18n/copy";
import { defaultLocale, type Locale } from "@/i18n/locale";
import type { ClusterEntity, EntityCluster } from "@/types";

const COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
];

interface Props {
  clusters: EntityCluster[];
  locale?: Locale;
}

interface TreemapContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  fill?: string;
}

export function ClusterTreemap({
  clusters,
  locale = defaultLocale,
}: Props) {
  const copy = getCopy(locale);
  const data = clusters.map((cluster, index) => ({
    name: cluster.cluster_name,
    size: Array.isArray(cluster.entities) ? cluster.entities.length : 1,
    fill: COLORS[index % COLORS.length],
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.dashboard.charts.clustersTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <Treemap
            data={data}
            dataKey="size"
            aspectRatio={4 / 3}
            stroke="#fff"
            content={({ x, y, width, height, name, fill }: TreemapContentProps) => (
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
                {(width ?? 0) > 60 && (height ?? 0) > 30 && (
                  <text
                    x={(x ?? 0) + (width ?? 0) / 2}
                    y={(y ?? 0) + (height ?? 0) / 2}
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
          {clusters.map((cluster, index) => (
            <div key={cluster.id} className="flex items-start gap-3">
              <div
                className="mt-0.5 h-4 w-4 shrink-0 rounded"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <div>
                <p className="font-medium">{cluster.cluster_name}</p>
                <p className="text-sm text-muted-foreground">
                  {cluster.description}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {Array.isArray(cluster.entities)
                    ? cluster.entities
                        .map((entity: ClusterEntity) => entity.name)
                        .join(", ")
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
