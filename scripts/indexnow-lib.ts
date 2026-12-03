// indexnow-lib.ts — reine Hilfsfunktionen für scripts/indexnow.ts (testbar ohne
// Netzwerk und Dateisystem). IndexNow meldet Bing (und Yandex, Seznam, Naver …)
// geänderte URLs, damit sie schneller neu gecrawlt werden. Google nutzt
// IndexNow nicht; die Sitemap für Google bleibt davon unberührt.
//
// Protokoll: https://www.indexnow.org/documentation
//   POST https://api.indexnow.org/indexnow
//   { host, key, keyLocation, urlList }  (max. 10.000 URLs je Anfrage)
//   200 = OK, 202 = angenommen (Schlüssel wird noch geprüft),
//   400/403/422/429 = Fehler (Format, Schlüssel ungültig, URL fremd, zu viele Anfragen)

import { createHash } from 'node:crypto';

export const SITE_ORIGIN = 'https://kodinitools.com';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
/** Öffentlicher Schlüssel; liegt als public/<KEY>.txt im Webroot (kein Geheimnis). */
export const INDEXNOW_KEY = 'dd7f7a9a4b7ad04b4b972101b84388b9';
export const MAX_URLS_PER_REQUEST = 10_000;
/** Hash für URLs ohne Datei im Astro-Build (eigenständige Tool-Apps). */
export const EXTERNAL_HASH = 'extern';

export type IndexNowState = Record<string, string>;

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

/** Liest alle <loc>-Einträge einer Sitemap (XML-Entities werden aufgelöst). */
export function sitemapLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) =>
    (m[1] ?? '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&'),
  );
}

/**
 * Pfad der gebauten HTML-Datei in dist/ für eine URL, oder null, wenn die URL
 * nicht aus dem Astro-Build stammt (andere Domain, Query wie ?lang=en der
 * Tool-Apps, Datei mit Endung außer .html).
 */
export function distFileFor(url: string, origin = SITE_ORIGIN): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.origin !== origin || parsed.search || parsed.hash) return null;
  const pathname = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
  if (pathname.split('/').includes('..')) return null;
  if (pathname === '' || pathname.endsWith('/')) return `${pathname}index.html`;
  if (pathname.endsWith('.html')) return pathname;
  if (/\.[a-z0-9]+$/i.test(pathname)) return null;
  return `${pathname}/index.html`;
}

/**
 * Inhalts-Hash einer gebauten Seite. Gehashte Bundle-Namen (/_astro/xyz.ABC123.js)
 * werden vorher neutralisiert, damit eine geänderte gemeinsame CSS-/JS-Datei
 * nicht jede Seite als „geändert“ meldet.
 */
export function pageHash(html: string): string {
  const normalized = html.replace(/\/_astro\/[^"'\s)]+/g, '/_astro/*');
  return createHash('sha256').update(normalized).digest('hex');
}

/**
 * Geänderte URLs: neu (nicht im Status) oder mit anderem Hash als beim letzten
 * erfolgreichen Senden. Mit `all` werden alle URLs gemeldet.
 */
export function changedUrls(
  current: Record<string, string>,
  previous: IndexNowState,
  all = false,
): string[] {
  return Object.keys(current).filter((url) => all || previous[url] !== current[url]);
}

export function buildPayload(
  urls: string[],
  key = INDEXNOW_KEY,
  origin = SITE_ORIGIN,
): IndexNowPayload {
  return {
    host: new URL(origin).host,
    key,
    keyLocation: `${origin}/${key}.txt`,
    urlList: urls,
  };
}

/** Teilt eine URL-Liste in Pakete mit höchstens `size` Einträgen. */
export function chunk<T>(items: T[], size = MAX_URLS_PER_REQUEST): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Klartext zu den IndexNow-Antwortcodes. */
export function describeStatus(status: number): { ok: boolean; message: string } {
  switch (status) {
    case 200:
      return { ok: true, message: 'OK – URLs übermittelt.' };
    case 202:
      return { ok: true, message: 'Angenommen – Schlüssel wird noch geprüft.' };
    case 400:
      return { ok: false, message: 'Ungültige Anfrage (Format).' };
    case 403:
      return {
        ok: false,
        message: 'Schlüssel ungültig – ist die Schlüsseldatei im Webroot erreichbar?',
      };
    case 422:
      return { ok: false, message: 'URL gehört nicht zum Host oder Schlüssel passt nicht.' };
    case 429:
      return { ok: false, message: 'Zu viele Anfragen – später erneut versuchen.' };
    default:
      return { ok: false, message: `Unerwartete Antwort (HTTP ${status}).` };
  }
}
