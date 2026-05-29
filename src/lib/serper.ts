import type { SerperResponse } from "@/types";

export async function searchGoogle(keyword: string): Promise<SerperResponse> {
  const response = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": process.env.SERPER_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q: keyword,
      gl: "tw",
      hl: "zh-TW",
      num: 10,
    }),
  });

  if (!response.ok) {
    console.error(`Serper API error: ${response.status} ${response.statusText}`);
    throw new Error("Search API request failed");
  }

  return response.json();
}
