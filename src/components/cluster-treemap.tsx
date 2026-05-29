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
