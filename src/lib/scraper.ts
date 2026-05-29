import axios from "axios";
import * as cheerio from "cheerio";

const MAX_CONTENT_LENGTH = 5000;
const SCRAPE_TIMEOUT_MS = 5000;

const REMOVE_SELECTORS = [
  "script", "style", "nav", "footer", "header",
  "iframe", "noscript", ".ad", ".ads", ".advertisement",
  ".sidebar", ".menu", ".navigation", ".comment", ".comments",
];

export async function scrapePage(url: string): Promise<string | null> {
  try {
    const { data: html } = await axios.get(url, {
      timeout: SCRAPE_TIMEOUT_MS,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7",
      },
      maxRedirects: 3,
      responseType: "text",
    });

    const $ = cheerio.load(html);

    REMOVE_SELECTORS.forEach((sel) => $(sel).remove());

    let text = "";
    const contentEl = $("article").first().length
      ? $("article").first()
      : $("main").first().length
        ? $("main").first()
        : $("body");

    text = contentEl
      .text()
      .replace(/\s+/g, " ")
      .trim();

    if (text.length > MAX_CONTENT_LENGTH) {
      text = text.slice(0, MAX_CONTENT_LENGTH);
    }

    return text.length > 100 ? text : null;
  } catch {
    return null;
  }
}

export async function scrapePages(
  urls: string[]
): Promise<(string | null)[]> {
  const results = await Promise.allSettled(
    urls.map((url) => scrapePage(url))
  );

  return results.map((r) => (r.status === "fulfilled" ? r.value : null));
}
