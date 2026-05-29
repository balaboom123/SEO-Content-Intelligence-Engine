"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SerpResult } from "@/types";

interface Props {
  serpResults: SerpResult[];
}

export function EntityBarChart({ serpResults }: Props) {
  const data = serpResults.map((r) => ({
    name: `#${r.rank}`,
    entities: r.entity_count,
    title: r.title?.slice(0, 30) ?? "",
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>各文章 Entity 數量</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis type="category" dataKey="name" width={40} />
            <Tooltip
              formatter={(value: number) => [`${value} 個 Entity`, "數量"]}
              labelFormatter={(label: string) => {
                const item = data.find((d) => d.name === label);
                return item?.title ?? label;
              }}
            />
            <Bar dataKey="entities" fill="#3b82f6" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
