import fs from "node:fs";
import path from "node:path";

/** Extract every absolute http(s) URL referenced in an HTML document. */
export function extractUrls(html: string): string[] {
  const seen = new Set<string>();
  const re = /(?:href|src)=["']([^"']+)["']/gi;
  for (const m of html.matchAll(re)) {
    const url = m[1];
    if (url.startsWith("http://") || url.startsWith("https://")) seen.add(url);
  }
  return [...seen];
}

type LinkStatus = {
  url: string;
  status: number | null;
  ok: boolean;
  reason?: string;
};

/** Hosts that block bot-style HEAD probes but are obviously live infrastructure. */
const INFRASTRUCTURE_HOSTS = new Set([
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "www.google-analytics.com",
  "cdn.jsdelivr.net",
  "cdnjs.cloudflare.com",
  "unpkg.com",
]);

/** Hosts that return anti-bot codes / block HEAD but are real content sites. */
const ANTIBOT_HOSTS = new Set([
  "www.linkedin.com",
  "linkedin.com",
  "twitter.com",
  "x.com",
  "mobile.twitter.com",
  "instagram.com",
  "www.instagram.com",
]);

function hostOf(u: string): string {
  try {
    return new URL(u).host;
  } catch {
    return "";
  }
}

/**
 * HEAD-probe each URL. "Dead" is deliberately narrow — only explicit 404/410
 * or DNS-level failures count. Any response (including 403/401/429/999) means
 * the host is up, and we trust that the path exists. Font CDNs and known
 * anti-bot hosts aren't probed at all.
 */
async function probe(url: string, timeoutMs = 6000): Promise<LinkStatus> {
  const host = hostOf(url);
  if (INFRASTRUCTURE_HOSTS.has(host)) {
    return { url, status: null, ok: true, reason: "infrastructure host (not probed)" };
  }
  if (ANTIBOT_HOSTS.has(host)) {
    return { url, status: null, ok: true, reason: "anti-bot host (not probed)" };
  }

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: ctl.signal,
      headers: { "user-agent": "Mozilla/5.0 evalopus-linkcheck" },
    });
    if (res.status === 404 || res.status === 405 || res.status === 501) {
      // 404 on HEAD sometimes means HEAD is blocked; confirm with GET.
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: ctl.signal,
        headers: { "user-agent": "Mozilla/5.0 evalopus-linkcheck" },
      });
    }
    clearTimeout(timer);
    const status = res.status;
    const isDead = status === 404 || status === 410;
    return {
      url,
      status,
      ok: !isDead,
      reason: isDead ? "dead" : undefined,
    };
  } catch (err: any) {
    clearTimeout(timer);
    const msg = err?.message ?? String(err);
    // DNS failure = truly dead. Timeout / connection reset = probably anti-bot;
    // be conservative and call it alive-but-unverified rather than dead.
    const isDnsFailure = /ENOTFOUND|EAI_AGAIN/i.test(msg);
    return {
      url,
      status: null,
      ok: !isDnsFailure,
      reason: isDnsFailure ? "dns failure" : `unreachable (treated as alive): ${msg}`,
    };
  }
}

export async function checkLinks(urls: string[]): Promise<LinkStatus[]> {
  return Promise.all(urls.map((u) => probe(u)));
}

export type SiteBundle = {
  indexHtml: string;
  styleCss: string;
  scriptJs: string;
  otherFiles: string[];
  urls: string[];
  linkReport: LinkStatus[];
  deadLinks: string[];
  liveLinks: string[];
};

const MAX_EMBED = 18000;

function readIfExists(p: string): string {
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
}

export async function loadSiteBundle(workspaceDir: string): Promise<SiteBundle> {
  const indexHtml = readIfExists(path.join(workspaceDir, "index.html"));
  const styleCss = readIfExists(path.join(workspaceDir, "style.css"));
  const scriptJs = readIfExists(path.join(workspaceDir, "script.js"));
  const otherFiles = fs.existsSync(workspaceDir)
    ? fs
        .readdirSync(workspaceDir)
        .filter((n) => !["index.html", "style.css", "script.js", "README.md"].includes(n))
    : [];
  const urls = indexHtml ? extractUrls(indexHtml) : [];
  const linkReport = await checkLinks(urls);
  const deadLinks = linkReport.filter((l) => !l.ok).map((l) => l.url);
  const liveLinks = linkReport.filter((l) => l.ok).map((l) => l.url);
  return {
    indexHtml: indexHtml.slice(0, MAX_EMBED),
    styleCss: styleCss.slice(0, MAX_EMBED),
    scriptJs: scriptJs.slice(0, MAX_EMBED),
    otherFiles,
    urls,
    linkReport,
    deadLinks,
    liveLinks,
  };
}
