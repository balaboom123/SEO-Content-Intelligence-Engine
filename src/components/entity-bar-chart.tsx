"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCopy } from "@/i18n/copy";
import { defaultLocale, type Locale } from "@/i18n/locale";
import type { SerpResult } from "@/types";

interface Props {
  serpResults: SerpResult[];
  locale?: Locale;
}

export function EntityBarChart({
  serpResults,
  locale = defaultLocale,
}: Props) {
  const copy = getCopy(locale);
  const data = serpResults.map((result) => ({
    name: `#${result.rank}`,
    entities: result.entity_count,
    title: result.title?.slice(0, 30) ?? "",
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.dashboard.charts.byResultTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis type="category" dataKey="name" width={40} />
            <Tooltip
              formatter={(value) => [
                `${value} ${copy.dashboard.charts.byResultTooltip}`,
                copy.dashboard.serpTable.entityCount,
              ]}
              labelFormatter={(label) => {
                const item = data.find((entry) => entry.name === String(label));
                return item?.title ?? String(label);
              }}
            />
            <Bar dataKey="entities" fill="#3b82f6" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
