// Meldet geänderte URLs aus dist/sitemap.xml per IndexNow an Bing & Co.
// Läuft NIE automatisch – nach einem Deploy manuell aufrufen (siehe docs/INDEXNOW.md):
//
//   npm run indexnow -- --dry-run          # nur anzeigen, nichts senden
//   npm run indexnow                       # geänderte URLs senden
//   npm run indexnow -- --all              # alle URLs der Sitemap senden
//   npm run indexnow -- --url https://kodinitools.com/faq/   # gezielt (mehrfach möglich)
//
// „Geändert“ = Inhalts-Hash der gebauten Seite in dist/ weicht vom letzten
// erfolgreichen Senden ab (Status in .kodini-deploy/indexnow-state.json, nicht
// im Git). Tool-Apps außerhalb des Astro-Builds werden nur beim ersten Mal oder
// mit --all/--url gemeldet. Optionen: --dist <ordner>, --state <datei>.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  EXTERNAL_HASH,
  INDEXNOW_ENDPOINT,
  INDEXNOW_KEY,
  SITE_ORIGIN,
  buildPayload,
  changedUrls,
  chunk,
  describeStatus,
  distFileFor,
  pageHash,
  sitemapLocs,
  type IndexNowState,
} from './indexnow-lib';

function parseArgs(argv: string[]) {
  const opts = {
    dryRun: false,
    all: false,
    urls: [] as string[],
    dist: 'dist',
    state: '.kodini-deploy/indexnow-state.json',
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const value = argv[++i];
      if (!value) throw new Error(`${arg} braucht einen Wert.`);
      return value;
    };
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--all') opts.all = true;
    else if (arg === '--url') opts.urls.push(next());
    else if (arg === '--dist') opts.dist = next();
    else if (arg === '--state') opts.state = next();
    else throw new Error(`Unbekannte Option: ${arg}`);
  }
  return opts;
}

function readState(file: string): IndexNowState {
  if (!existsSync(file)) return {};
  try {
    const data: unknown = JSON.parse(readFileSync(file, 'utf-8'));
    return data && typeof data === 'object' ? (data as IndexNowState) : {};
  } catch {
    console.warn(`Status ${file} unlesbar – alle URLs gelten als neu.`);
    return {};
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const distDir = resolve(opts.dist);
  const sitemapFile = join(distDir, 'sitemap.xml');
  if (!existsSync(sitemapFile)) {
    throw new Error(`${sitemapFile} fehlt – zuerst bauen (npm run build bzw. deploy.sh).`);
  }
  if (!existsSync(join('public', `${INDEXNOW_KEY}.txt`))) {
    throw new Error(`Schlüsseldatei public/${INDEXNOW_KEY}.txt fehlt.`);
  }

  // Aktuelle Hashes aller Sitemap-URLs.
  const current: Record<string, string> = {};
  for (const url of sitemapLocs(readFileSync(sitemapFile, 'utf-8'))) {
    const rel = distFileFor(url);
    const file = rel ? join(distDir, rel) : null;
    current[url] = file && existsSync(file) ? pageHash(readFileSync(file, 'utf-8')) : EXTERNAL_HASH;
  }

  const previous = readState(opts.state);
  let urls: string[];
  if (opts.urls.length) {
    const foreign = opts.urls.filter((u) => !u.startsWith(`${SITE_ORIGIN}/`));
    if (foreign.length) throw new Error(`Nur ${SITE_ORIGIN}-URLs erlaubt: ${foreign.join(', ')}`);
    urls = opts.urls;
  } else {
    urls = changedUrls(current, previous, opts.all);
  }

  if (!urls.length) {
    console.log('Keine geänderten URLs – nichts zu senden.');
    return;
  }
  console.log(`${urls.length} URL(s)${opts.dryRun ? ' würden gesendet' : ''}:`);
  for (const u of urls) console.log(`  ${u}`);
  if (opts.dryRun) return;

  for (const batch of chunk(urls)) {
    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(buildPayload(batch)),
      signal: AbortSignal.timeout(20_000),
    });
    const { ok, message } = describeStatus(res.status);
    console.log(`IndexNow HTTP ${res.status}: ${message}`);
    if (!ok) {
      process.exitCode = 1;
      return; // Status nicht speichern – beim nächsten Lauf erneut versuchen.
    }
    for (const u of batch) if (current[u]) previous[u] = current[u];
  }

  mkdirSync(dirname(opts.state), { recursive: true });
  writeFileSync(opts.state, JSON.stringify(previous, null, 2) + '\n');
  console.log(`Status gespeichert: ${opts.state}`);
}

main().catch((error: unknown) => {
  console.error(`[indexnow] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
