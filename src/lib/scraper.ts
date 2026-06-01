import axios from "axios";
import * as cheerio from "cheerio";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const MAX_CONTENT_LENGTH = 5000;
const SCRAPE_TIMEOUT_MS = 5000;

const REMOVE_SELECTORS = [
  "script", "style", "nav", "footer", "header",
  "iframe", "noscript", ".ad", ".ads", ".advertisement",
  ".sidebar", ".menu", ".navigation", ".comment", ".comments",
];

// SSRF guard: reject any address that resolves to a non-public range.
function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0) return true; // private, loopback, "this host"
    if (a === 169 && b === 254) return true; // link-local (cloud metadata)
    if (a === 172 && b >= 16 && b <= 31) return true; // private
    if (a === 192 && b === 168) return true; // private
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }
  // IPv6 (normalize mapped IPv4 and shorthand)
  const v6 = ip.toLowerCase();
  if (v6 === "::1" || v6 === "::") return true; // loopback / unspecified
  if (v6.startsWith("fc") || v6.startsWith("fd")) return true; // unique-local fc00::/7
  if (v6.startsWith("fe8") || v6.startsWith("fe9") || v6.startsWith("fea") || v6.startsWith("feb")) {
    return true; // link-local fe80::/10
  }
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIp(mapped[1]);
  return false;
}

async function isSafeUrl(url: string): Promise<boolean> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;

  const host = parsed.hostname;
  // Literal IP in the URL — check directly.
  if (isIP(host)) return !isPrivateIp(host);

  try {
    const addresses = await lookup(host, { all: true });
    return addresses.length > 0 && addresses.every((a) => !isPrivateIp(a.address));
  } catch {
    return false;
  }
}

// Synchronous guard used during redirects (no async DNS available there).
function hostLooksPrivate(hostname: string): boolean {
  if (!hostname) return true;
  if (hostname === "localhost") return true;
  if (isIP(hostname)) return isPrivateIp(hostname);
  return false;
}

export async function scrapePage(url: string): Promise<string | null> {
  try {
    if (!(await isSafeUrl(url))) return null;

    const { data: html } = await axios.get(url, {
      timeout: SCRAPE_TIMEOUT_MS,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7",
      },
      maxRedirects: 3,
      maxContentLength: 1_000_000,
      responseType: "text",
      // Reject redirects that point at private hosts (SSRF via redirect).
      beforeRedirect: (options) => {
        if (hostLooksPrivate(options.hostname ?? options.host ?? "")) {
          throw new Error("Redirect to private host blocked");
        }
      },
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
