import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  EXTERNAL_HASH,
  INDEXNOW_KEY,
  buildPayload,
  changedUrls,
  chunk,
  describeStatus,
  distFileFor,
  pageHash,
  sitemapLocs,
} from '../../scripts/indexnow-lib';

describe('Webroot-Dateien für Bing', () => {
  it('BingSiteAuth.xml enthält genau die Bing-Nutzerkennung', () => {
    const xml = readFileSync('public/BingSiteAuth.xml', 'utf-8');
    expect(xml).toBe(
      '<?xml version="1.0"?>\n<users>\n\t<user>474B14C15047C43EA5CFAD157E29C7C7</user>\n</users>',
    );
  });

  it('IndexNow-Schlüsseldatei enthält nur den Schlüssel', () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-zA-Z0-9-]{8,128}$/);
    expect(readFileSync(`public/${INDEXNOW_KEY}.txt`, 'utf-8')).toBe(INDEXNOW_KEY);
  });

  it('robots.txt sperrt die Dateien nicht', () => {
    const robots = readFileSync('public/robots.txt', 'utf-8');
    expect(robots).not.toMatch(/Disallow:\s*\/(BingSiteAuth|[0-9a-f]{32})/);
  });
});

describe('sitemapLocs', () => {
  it('liest alle <loc> und löst Entities auf', () => {
    const xml =
      '<urlset><url><loc>https://kodinitools.com/</loc></url>' +
      '<url><loc>https://kodinitools.com/a/?lang=en&amp;x=1</loc></url></urlset>';
    expect(sitemapLocs(xml)).toEqual([
      'https://kodinitools.com/',
      'https://kodinitools.com/a/?lang=en&x=1',
    ]);
  });
});

describe('distFileFor', () => {
  it('ordnet Astro-URLs den gebauten Dateien zu', () => {
    expect(distFileFor('https://kodinitools.com/')).toBe('index.html');
    expect(distFileFor('https://kodinitools.com/en/faq/')).toBe('en/faq/index.html');
    expect(distFileFor('https://kodinitools.com/foo.html')).toBe('foo.html');
    expect(distFileFor('https://kodinitools.com/equaliser19/faq')).toBe(
      'equaliser19/faq/index.html',
    );
  });

  it('liefert null für Query-URLs, fremde Hosts, Dateien und ungültige URLs', () => {
    expect(distFileFor('https://kodinitools.com/audiokonverter/?lang=en')).toBeNull();
    expect(distFileFor('https://example.com/')).toBeNull();
    expect(distFileFor('https://kodinitools.com/sitemap.xml')).toBeNull();
    expect(distFileFor('kein url')).toBeNull();
  });
});

describe('pageHash', () => {
  it('ignoriert geänderte Bundle-Hashes, erkennt echte Textänderungen', () => {
    const a = '<link href="/_astro/index.AbC123.css"><p>Hallo</p>';
    const b = '<link href="/_astro/index.XyZ789.css"><p>Hallo</p>';
    const c = '<link href="/_astro/index.XyZ789.css"><p>Hallo Welt</p>';
    expect(pageHash(a)).toBe(pageHash(b));
    expect(pageHash(a)).not.toBe(pageHash(c));
  });
});

describe('changedUrls', () => {
  const current = { 'u/a': 'h1', 'u/b': 'h2', 'u/c': EXTERNAL_HASH };

  it('meldet neue und geänderte URLs, nicht unveränderte', () => {
    expect(changedUrls(current, { 'u/a': 'h1', 'u/b': 'alt', 'u/c': EXTERNAL_HASH })).toEqual([
      'u/b',
    ]);
    expect(changedUrls(current, {})).toEqual(['u/a', 'u/b', 'u/c']);
  });

  it('meldet mit all=true alles', () => {
    expect(changedUrls(current, { ...current }, true)).toEqual(['u/a', 'u/b', 'u/c']);
  });
});

describe('buildPayload / chunk / describeStatus', () => {
  it('baut die IndexNow-Anfrage mit keyLocation im Webroot', () => {
    expect(buildPayload(['https://kodinitools.com/'])).toEqual({
      host: 'kodinitools.com',
      key: INDEXNOW_KEY,
      keyLocation: `https://kodinitools.com/${INDEXNOW_KEY}.txt`,
      urlList: ['https://kodinitools.com/'],
    });
  });

  it('teilt in Pakete', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 2)).toEqual([]);
  });

  it('wertet 200/202 als Erfolg, sonst Fehler', () => {
    expect(describeStatus(200).ok).toBe(true);
    expect(describeStatus(202).ok).toBe(true);
    for (const s of [400, 403, 422, 429, 500]) expect(describeStatus(s).ok).toBe(false);
  });
});
