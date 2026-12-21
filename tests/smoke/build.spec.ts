/**
 * Smoke-Tests gegen die Build-Ausgabe (dist/).
 *
 * Sie sichern ab, was bei Umbauten (Content Collections, i18n-Routing, …) nicht
 * kaputtgehen darf: dieselben URLs, korrekte Sprache, Canonical, hreflang-Paare
 * und eine vollständige Sitemap. Vorher muss `npm run build` gelaufen sein –
 * `npm run test:smoke` erledigt beides.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import expectedFiles from '../fixtures/build-files.json';
import mediaJson from '../../src/content/media.json';

const SITE = 'https://kodinitools.com';
const DIST = join(process.cwd(), 'dist');
/** Startseite im modernen Design (Admin > Layout): eigene Seite, Klassik-Prüfungen entfallen dort. */
const MODERN = (() => {
  const site = (mediaJson as { site?: { homeLayout?: string; modernDesign?: boolean } }).site;
  return site?.homeLayout === 'compact' && site?.modernDesign === true;
})();
const classicIt = MODERN ? it.skip : it;

if (!existsSync(join(DIST, 'index.html'))) {
  throw new Error('dist/ fehlt – zuerst `npm run build` ausführen (oder `npm run test:smoke`).');
}

/** Alle Dateien unter dist/ als Pfade relativ zu dist/ mit „/“. */
function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory()
      ? listFiles(full)
      : [relative(DIST, full).split(sep).join('/')];
  });
}

const allFiles = listFiles(DIST);
const buildFiles = allFiles
  .filter((f) => /\.(html|xml|json)$/.test(f))
  .filter((f) => !f.startsWith('fontawesome/') && !f.startsWith('partials/'))
  .sort();

/** Weiterleitungen (redirects in astro.config.ts): kurze Meta-Refresh-Seiten, keine Inhaltsseiten. */
const REDIRECT_PAGES: Record<string, string> = {
  'home/index.html': '/',
  'startseite/index.html': '/',
  'en/home/index.html': '/en/',
};

/** Inhaltsseiten = alle index.html-Dateien (ohne 404, SSI-Partials und Weiterleitungen). */
const pages = buildFiles.filter(
  (f) => (f === 'index.html' || f.endsWith('/index.html')) && !(f in REDIRECT_PAGES),
);

/** dist-Pfad → öffentliche URL, z. B. „blog/x/index.html“ → „https://kodinitools.com/blog/x/“. */
const urlOf = (file: string) => `${SITE}/${file.replace(/index\.html$/, '')}`;
/** Öffentliche URL → dist-Pfad. */
const fileOf = (url: string) => `${url.slice(SITE.length + 1)}index.html`;

const read = (file: string) => readFileSync(join(DIST, file), 'utf-8');

function attr(html: string, pattern: RegExp): string[] {
  return [...html.matchAll(pattern)].map((m) => m[1] ?? '');
}

function head(file: string) {
  const html = read(file);
  const alternates = Object.fromEntries(
    [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [
      m[1],
      m[2],
    ]),
  ) as Record<string, string>;
  return {
    lang: attr(html, /<html[^>]*\slang="([^"]+)"/g)[0],
    canonicals: attr(html, /<link rel="canonical" href="([^"]+)"/g),
    title: attr(html, /<title>([^<]*)<\/title>/g)[0]?.trim() ?? '',
    description: attr(html, /<meta name="description" content="([^"]*)"/g)[0] ?? '',
    alternates,
  };
}

describe('Build-Ausgabe', () => {
  it('erzeugt genau die erwarteten Seiten und Dateien (URL-Stabilität)', () => {
    // Bei gewollten neuen/entfernten Seiten tests/fixtures/build-files.json anpassen.
    expect(buildFiles).toEqual(expectedFiles);
  });

  it('enthält die 404-Seite', () => {
    expect(allFiles).toContain('404.html');
  });

  it.each(Object.entries(REDIRECT_PAGES))(
    '%s leitet auf %s weiter (noindex, Canonical, nicht in der Sitemap)',
    (file, target) => {
      const html = read(file);
      expect(html).toContain(`http-equiv="refresh" content="0;url=${target}"`);
      expect(html).toContain('<meta name="robots" content="noindex">');
      expect(html).toContain(`<link rel="canonical" href="${SITE}${target}">`);
      expect(read('sitemap.xml')).not.toContain(urlOf(file));
    },
  );
});

describe.each(pages)('Seite %s', (file) => {
  const meta = head(file);
  const expectedLang = file.startsWith('en/') ? 'en' : 'de';

  it(`hat <html lang="${expectedLang}">`, () => {
    expect(meta.lang).toBe(expectedLang);
  });

  it('hat genau einen Canonical auf die eigene URL', () => {
    expect(meta.canonicals).toEqual([urlOf(file)]);
  });

  it('hat genau eine <main>-Landmarke (Barrierefreiheit, Lighthouse)', () => {
    expect(read(file).match(/<main[\s>]/g) ?? []).toHaveLength(1);
  });

  it.skipIf(file.startsWith('admin/'))(
    'öffnet den Adminbereich per Strg+Shift+Alt+K (versteckter Zugang)',
    () => {
      expect(read(file)).toMatch(/e\.altKey && e\.code === 'KeyK'[\s\S]{0,120}\/admin\//);
    },
  );

  it('hat Titel und Meta-Description', () => {
    expect(meta.title.length).toBeGreaterThan(0);
    expect(meta.description.length).toBeGreaterThan(0);
  });

  it('hat wechselseitige hreflang-Paare (de/en/x-default)', () => {
    const { de, en } = meta.alternates;
    expect(de, 'hreflang="de" fehlt').toBeTruthy();
    expect(en, 'hreflang="en" fehlt').toBeTruthy();
    expect(meta.alternates['x-default']).toBe(de);
    expect(meta.alternates[expectedLang]).toBe(urlOf(file));

    const other = expectedLang === 'de' ? en : de;
    expect(pages, `Gegenstück ${other} nicht gebaut`).toContain(fileOf(other));
    expect(head(fileOf(other)).alternates[expectedLang]).toBe(urlOf(file));
  });
});

describe('sitemap.xml', () => {
  const xml = read('sitemap.xml');
  const locs = attr(xml, /<loc>([^<]+)<\/loc>/g);

  it('enthält jede Inhaltsseite', () => {
    for (const file of pages) expect(locs).toContain(urlOf(file));
  });

  it('enthält verlinkte Seiten außerhalb von Astro (Galerie, Datenschutz, Tool-Unterseiten)', () => {
    for (const url of [
      `${SITE}/bildergalerie/`,
      `${SITE}/datenschutz/`,
      `${SITE}/favicon-tool/`,
      `${SITE}/equaliser19/faq`,
      `${SITE}/playlistkonverter/faq.html`,
      `${SITE}/playlistkonverter/funktion.html`,
    ]) {
      expect(locs).toContain(url);
    }
  });

  it('Tool-Seiten: englische Fassung (?lang=en) mit hreflang de/en/x-default', () => {
    for (const url of [
      `${SITE}/audiokonverter/`,
      `${SITE}/bilderseriebearbeiten/`,
      `${SITE}/playlistkonverter/faq.html`,
      `${SITE}/datenschutz/`,
      `${SITE}/favicon-tool/`,
    ]) {
      expect(locs).toContain(`${url}?lang=en`);
      for (const loc of [url, `${url}?lang=en`]) {
        const entry = xml.split('<url>').find((u) => u.includes(`<loc>${loc}</loc>`)) ?? '';
        expect(attr(entry, /hreflang="([^"]+)" href="([^"]+)"/g)).toEqual([
          'de',
          'en',
          'x-default',
        ]);
        expect(entry).toContain(`hreflang="en" href="${url}?lang=en"`);
        expect(entry).toContain(`hreflang="x-default" href="${url}"`);
      }
    }
  });

  it('Unterseiten der Tool-Apps (früher eigene Tool-Sitemaps) mit ?lang=en', () => {
    for (const url of [
      `${SITE}/collagemaker/faq`,
      `${SITE}/texteditor/blog`,
      `${SITE}/videokonverter/app/`,
      `${SITE}/visualizer/blog`,
      `${SITE}/bildkonverter/konvertieren/jpg-zu-png`,
    ]) {
      expect(locs).toContain(url);
      expect(locs).toContain(`${url}?lang=en`);
    }
  });

  it('keine entfernten oder umgezogenen Tool-Seiten (Prüfung 09.12.2026)', () => {
    // Bildkonverter hat diese Paare entfernt (kein eigenes HTML mehr, Rückfall auf die
    // Startseite ohne Canonical); der Videokonverter liegt unter /app/.
    for (const url of [
      `${SITE}/bildkonverter/konvertieren/gif-zu-webp`,
      `${SITE}/bildkonverter/konvertieren/heic-zu-jpg`,
      `${SITE}/bildkonverter/konvertieren/heic-zu-png`,
      `${SITE}/bildkonverter/konvertieren/png-zu-svg`,
      `${SITE}/videokonverter/converter.html`,
    ]) {
      expect(locs).not.toContain(url);
      expect(locs).not.toContain(`${url}?lang=en`);
    }
  });

  it('indexierbare Tool-Unterseiten mit eigenem Canonical und ?lang=en (Prüfung 25.11.2026)', () => {
    for (const url of [
      `${SITE}/alarmtool/app/`,
      `${SITE}/bildkonverter/download`,
      `${SITE}/bildkonverter/faq`,
      `${SITE}/mp3konverter/app/`,
      `${SITE}/playlist_generator/download`,
      `${SITE}/playlistkonverter/app.html`,
      `${SITE}/ultimativer-musikplayer/app/`,
    ]) {
      expect(locs).toContain(url);
      expect(locs).toContain(`${url}?lang=en`);
    }
  });

  it('reine App-Seiten mit Canonical auf die Tool-Startseite fehlen', () => {
    for (const url of [
      `${SITE}/audionormalisierer/app`,
      `${SITE}/collagemaker/editor`,
      `${SITE}/equaliser19/app`,
      `${SITE}/kodini-color-extractor/app`,
      `${SITE}/kodini-color-extractor/generator`,
      `${SITE}/visualizer/app`,
    ]) {
      expect(locs).not.toContain(url);
      expect(locs).not.toContain(`${url}?lang=en`);
    }
  });

  it('llms.txt listet jeden Blog-Artikel (DE/EN) und die Tools mit englischer Fassung', () => {
    const llms = read('llms.txt');
    expect(llms.startsWith('# KodiniTools\n')).toBe(true);
    const articles = pages.filter((f) => /^(en\/)?blog\/[^/]+\/index\.html$/.test(f));
    expect(articles.length).toBeGreaterThan(0);
    for (const file of articles) expect(llms, file).toContain(`](${urlOf(file)})`);
    expect(llms).toContain('](https://kodinitools.com/bildkonverter/)');
    expect(llms).toContain('](https://kodinitools.com/bildkonverter/?lang=en)');
  });

  it.each([
    ['index.html', /Alle \d+ Alle Tools/, '/blog/bildformat-waehlen/'],
    ['en/index.html', /Show all \d+ All Tools/, '/en/blog/choose-image-format/'],
  ])(
    '%s: Knopf im Reiter „Alle“ ohne Doppelung, Textlinks unter dem Raster',
    (file, doubled, guide) => {
      const html = read(file);
      expect(html).not.toMatch(doubled);
      expect(html).toContain('id="mh-popular-title"');
      expect(html).toContain(`href="${guide}"`);
    },
  );

  it('robots.txt sperrt nur den Admin-Bereich', () => {
    const robots = read('robots.txt');
    expect(attr(robots, /^Disallow: (.+)$/gm)).toEqual(['/admin/']);
  });

  it('Bing-Verifizierung und IndexNow-Schlüssel liegen im Webroot', () => {
    expect(read('BingSiteAuth.xml')).toContain('<user>474B14C15047C43EA5CFAD157E29C7C7</user>');
    const keyFiles = allFiles.filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
    expect(keyFiles).toHaveLength(1);
    expect(read(keyFiles[0] ?? '')).toBe(keyFiles[0]?.replace(/\.txt$/, ''));
  });

  it('robots.txt verweist nur auf diese eine Sitemap', () => {
    const robots = read('robots.txt');
    expect(attr(robots, /^Sitemap: (.+)$/gm)).toEqual([`${SITE}/sitemap.xml`]);
  });

  it('enthält keine doppelten URLs', () => {
    expect(new Set(locs).size).toBe(locs.length);
  });

  it('enthält nur absolute URLs der Domain', () => {
    for (const loc of locs) expect(loc.startsWith(`${SITE}/`)).toBe(true);
  });
});

// Die Einbindung in alle HTML-Seiten übernimmt nginx (sub_filter vor </body>).
it('liefert /kt-heartbeat.js aus', () => {
  expect(allFiles).toContain('kt-heartbeat.js');
});

it('bindet /kt-heartbeat.js nicht selbst ein (sonst doppelt neben nginx)', () => {
  for (const file of pages) expect(read(file), file).not.toContain('/kt-heartbeat.js');
});

describe.each(['blog/index.html', 'en/blog/index.html'])('Blog-Übersicht %s', (file) => {
  it('hebt keinen Beitrag separat hervor, alle stehen in der Liste', () => {
    const html = read(file);
    expect(html).not.toMatch(/class="blog-featured-card"/);
    const listStart = html.indexOf('class="blog-grid');
    expect(listStart).toBeGreaterThan(-1);
    expect(html.indexOf('data-slug=')).toBeGreaterThan(listStart);
  });
});

describe.each(['blog/search-index.json', 'en/blog/search-index.json'])('%s', (file) => {
  it('ist gültiges JSON und verweist nur auf gebaute Blogartikel', () => {
    const index = JSON.parse(read(file)) as Record<string, string>;
    const urls = Object.keys(index);
    expect(urls.length).toBeGreaterThan(0);
    for (const path of urls) expect(pages).toContain(fileOf(`${SITE}${path}`));
  });
});

describe.each([...pages, '404.html'])('Zeichensatz in %s', (file) => {
  // Lighthouse „Best Practices": <meta charset> muss in den ersten 1024 Byte stehen.
  it('deklariert UTF-8 in den ersten 1024 Byte', () => {
    const first = readFileSync(join(DIST, file)).subarray(0, 1024).toString('utf8');
    expect(first).toMatch(/<meta charset="utf-8"\s*\/?>/i);
  });
});

describe.each(pages)('Bild-URLs in %s', (file) => {
  it('verweist nur auf vorhandene /uploads-Bilder (kein 404 in der Konsole)', () => {
    const html = read(file);
    const refs = new Set(
      // Nur direkte Verweise (nach Anführungszeichen, Leerraum, Komma oder „(“),
      // nicht die verkleinerten Fassungen unter /_astro/rsz/…/uploads/….
      [
        ...html.matchAll(
          /(?<=["'(\s,])\/uploads\/[\w./-]+?\.(?:png|jpe?g|webp|avif|gif|svg)(?=["')\s,])/g,
        ),
      ].map((m) => m[0]),
    );
    for (const ref of refs) expect(allFiles, ref).toContain(ref.slice(1));
  });

  it('og:image, twitter:image und JSON-LD-Bilder zeigen auf gebaute Dateien', () => {
    const html = read(file);
    const urls = [
      ...attr(html, /<meta (?:property|name)="(?:og:image|twitter:image)" content="([^"]+)"/g),
      ...[
        ...html.matchAll(
          /"(?:url|image)":"(https:\/\/kodinitools\.com\/[^"]+\.(?:png|jpe?g|webp))"/g,
        ),
      ].map((m) => m[1] ?? ''),
    ];
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith(`${SITE}/`), url).toBe(true);
      expect(allFiles, url).toContain(url.slice(SITE.length + 1));
    }
  });

  it('nutzt die einheitliche theme-color', () => {
    expect(attr(read(file), /<meta name="theme-color" content="([^"]+)"/g)).toEqual(['#014f99']);
  });
});

describe('Barrierearme Variante', () => {
  it.each([...pages, '404.html'])('%s setzt class="kt-a11y" auf <html>', (file) => {
    expect(read(file)).toMatch(/<html[^>]*\sclass="kt-a11y"/);
  });
});

describe('JavaScript-Budget (Vue-Islands)', () => {
  const jsFiles = allFiles.filter((f) => f.startsWith('_astro/') && f.endsWith('.js'));
  const gzipSize = (file: string) => gzipSync(readFileSync(join(DIST, file))).length;

  // 48 KB seit der Dropzone im Hero (+4,4 KB, 21.12.2026). Ihr Bundle liegt immer in dist,
  // geladen wird es nur bei eingeschaltetem Schalter (siehe Test „Dropzone im Hero“).
  it('alle Island-Bundles zusammen ≤ 48 KB gzip', () => {
    const total = jsFiles.reduce((sum, f) => sum + gzipSize(f), 0);
    expect(total).toBeLessThanOrEqual(48 * 1024);
  });

  it('Dropzone-Bundle ≤ 6 KB gzip', () => {
    const files = jsFiles.filter((f) => f.includes('HeroDropzone'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(gzipSize(f), f).toBeLessThanOrEqual(6 * 1024);
  });

  it('Vue wird nur auf Seiten mit Island geladen (Startseiten)', () => {
    const withIslands = pages.filter((file) => read(file).includes('<astro-island'));
    expect(withIslands.sort()).toEqual(['en/index.html', 'index.html']);
  });
});

describe('Ladeverhalten (PageSpeed)', () => {
  it.each(pages)('%s lädt keine render-blockierenden Stylesheets', (file) => {
    expect(read(file)).not.toMatch(/<link[^>]+rel="stylesheet"[^>]+href="[^"]*\/_astro\//);
  });

  it.each(['index.html', 'en/index.html'])('%s lädt keine Videos sofort (nur lazy)', (file) => {
    const videos = read(file).match(/<video[^>]*>/g) ?? [];
    for (const video of videos) {
      expect(video).toContain('preload="none"');
      expect(video).not.toContain('autoplay');
    }
  });

  it.each(['index.html', 'en/index.html'])('%s hydriert Islands erst im Leerlauf', (file) => {
    for (const island of read(file).match(/<astro-island[^>]*>/g) ?? []) {
      expect(island).toContain('client="idle"');
    }
  });
});

describe('Hero-Titel (LCP)', () => {
  classicIt.each(['index.html', 'en/index.html'])(
    '%s rendert den Titel vollständig im HTML',
    (file) => {
      const html = read(file);
      const title = /<h1 class="hero-title"[^>]*>([^<]+)<\/h1>/.exec(html)?.[1]?.trim() ?? '';
      expect(title.length).toBeGreaterThan(10);
      expect(html).not.toContain('id="typedText"');
    },
  );
});

describe('Navigation (Tablet-Breite)', () => {
  // Die volle Leiste braucht etwa 1145px (EN); darunter muss das Hamburger-Menü greifen,
  // sonst liegen Hell/Dunkel und DE/EN ausserhalb des Bildschirms.
  it.each(['index.html', 'en/index.html', 'blog/index.html', 'en/faq/index.html'])(
    '%s schaltet erst ab 1180px auf die volle Leiste um',
    (file) => {
      const html = read(file);
      const rule =
        /@media\s*\(max-width:\s*(\d+)px\)\s*\{[^@]*?\.global-nav-hamburger\[[^\]]*\]\{display:flex\}/.exec(
          html,
        );
      expect(rule, 'Media-Query des Hamburger-Menüs').not.toBeNull();
      expect(Number(rule?.[1])).toBeGreaterThanOrEqual(1180);
    },
  );
});

describe('Navigation (Bildergalerie)', () => {
  classicIt.each([
    ['index.html', 'Bildergalerie', '/blog/', '/faq/'],
    ['en/index.html', 'Image Gallery', '/en/blog/', '/en/faq/'],
  ])('%s verlinkt die Bildergalerie zwischen Blog und FAQ', (file, label, blog, faq) => {
    const html = read(file);
    // Astro hängt Scope-Attribute an (data-astro-cid-…), daher nur bis zur Klasse prüfen.
    const navLink = (href: string) => html.indexOf(`<a href="${href}" class="global-nav-link"`);
    const at = navLink('https://kodinitools.com/bildergalerie/');
    expect(at, 'Bildergalerie-Link').toBeGreaterThan(-1);
    expect(html.indexOf(`>${label}</a>`, at)).toBeGreaterThan(at);
    expect(navLink(blog)).toBeLessThan(at);
    expect(navLink(faq)).toBeGreaterThan(at);
  });
});

describe('Navigation (Favicon-Generator)', () => {
  classicIt.each([
    ['index.html', 'Favicon-Generator'],
    ['en/index.html', 'Favicon Generator'],
  ])('%s führt den Favicon-Generator im Tools-Menü', (file, label) => {
    const html = read(file);
    const at = html.indexOf(
      '<a href="https://kodinitools.com/favicon-tool/" class="global-nav-dropdown-item"',
    );
    expect(at, 'Favicon-Link').toBeGreaterThan(-1);
    expect(html.indexOf(`>${label}</a>`, at)).toBeGreaterThan(at);
    // Steht hinter dem Texteditor, also im selben Dropdown „Tools“.
    expect(html.indexOf('<a href="https://kodinitools.com/texteditor/"')).toBeLessThan(at);
  });
});

describe('PDF-Editor (neues Tool, 23.11.2026)', () => {
  it.each([
    ['faq/index.html', 'PDF-Editor'],
    ['en/faq/index.html', 'PDF Editor'],
  ])('%s führt den PDF-Editor im Tools-Menü hinter dem Favicon-Generator', (file, label) => {
    const html = read(file);
    const at = html.indexOf(
      '<a href="https://kodinitools.com/pdf-editor/" class="global-nav-dropdown-item"',
    );
    expect(at, 'PDF-Link').toBeGreaterThan(-1);
    expect(html.indexOf(`>${label}</a>`, at)).toBeGreaterThan(at);
    expect(html.indexOf('<a href="https://kodinitools.com/favicon-tool/"')).toBeLessThan(at);
  });

  it.each(['nav', 'footer'])('Build erzeugt das englische Partial %s.en.html', (name) => {
    const html = read(`partials/${name}.en.html`);
    expect(html).toContain('ERZEUGT beim Build');
    expect(html).toContain("var DEFAULT_LANG = 'en';");
  });

  it('Partial nav.html (Tool-Seiten) führt den PDF-Editor mit Übersetzung', () => {
    const html = read('partials/nav.html');
    expect(html).toContain(
      '<a href="https://kodinitools.com/pdf-editor/" class="global-nav-dropdown-item" role="menuitem" data-i18n="nav.pdfEditor">PDF-Editor</a>',
    );
    expect(html).toContain("'nav.pdfEditor': 'PDF Editor'");
  });

  it.each(['index.html', 'en/index.html'])('%s zeigt die Toolkarte', (file) => {
    const html = read(file);
    // Klassisch trägt der Link die Kartendaten, modern der Rahmen um Link und Merk-Knopf.
    expect(html).toMatch(/<(a|div)[^>]*data-i18n-key="diverseTools\.pdfEditor"/);
    expect(html).toContain('https://kodinitools.com/pdf-editor/');
  });
});

describe('Verkleinerte Bildfassungen (srcset)', () => {
  it.each(['index.html', 'en/index.html'])('%s: jede srcset-Fassung liegt im Build', (file) => {
    const html = read(file);
    const urls = [...html.matchAll(/\/(_astro\/rsz\/[^\s",]+)/g)].map((m) => m[1]);
    for (const u of urls) expect(existsSync(join(DIST, u)), u).toBe(true);
  });
});

// Modernes Design: eigener describe-Block unten.
describe.skipIf(MODERN)('Seiten-Layout (Admin > Layout)', () => {
  // Folgt der Einstellung in media.json: Klassisch = HTML ohne Attribut und ohne
  // Kompakt-CSS, Kompakt = Attribut an #app und die Regeln inline.
  const site = (mediaJson as { site?: { homeLayout?: string; catBar?: boolean } }).site;
  const compact = site?.homeLayout === 'compact';
  const catBar = compact && site?.catBar !== false;
  it.each(['index.html', 'en/index.html'])(`%s entspricht dem Layout aus media.json`, (file) => {
    const html = read(file);
    if (compact) {
      expect(html).toContain('<div id="app" data-home-layout="compact"');
      expect(html).toContain("#app[data-home-layout='compact'] .hero-content");
    } else {
      expect(html).not.toContain('data-home-layout');
      expect(html).not.toContain('data-hero-media');
      expect(html).not.toContain('data-media-pos');
      expect(html).not.toContain('id="image-tools"');
    }
    // Kategorie-Leiste: Sprunglinks zeigen auf vorhandene Sektionen.
    if (catBar) {
      for (const id of ['audio-tools', 'image-tools', 'diverse-tools']) {
        expect(html).toContain(`href="#${id}"`);
        expect(html).toContain(`id="${id}"`);
      }
    } else {
      expect(html).not.toContain('class="cat-bar"');
    }
  });
});

describe('Verarbeitung der Tools (Admin > Layout)', () => {
  // Folgt media.json: aus = kein Eintrag im HTML (Standard), an = Plakette bzw. Filter.
  const site = (mediaJson as { site?: { toolBadge?: boolean; toolFilter?: boolean } }).site;
  const badge = site?.toolBadge === true;
  const filter = site?.toolFilter === true;
  it.each(['index.html', 'en/index.html'])('%s entspricht den Schaltern aus media.json', (file) => {
    const html = read(file);
    if (MODERN) {
      // Modernes Design: Plakette als Schlagwort in der Karte, kein Filter.
      expect(html.includes('class="mh-tag-proc"')).toBe(badge);
      expect(html).not.toContain('proc-filter"');
      return;
    }
    if (badge) {
      expect(html).toContain('class="processing-badge ');
      expect(html).toContain('class="processing-badge hybrid"');
    } else {
      expect(html).not.toContain('class="processing-badge');
    }
    if (filter) {
      expect(html).toContain('class="proc-filter"');
      expect(html).toContain('data-processing="hybrid"');
    } else {
      expect(html).not.toContain('proc-filter"');
      expect(html).not.toContain('data-processing=');
    }
  });
});

describe('Such-Overlay Strg+K (Admin > Layout > Suche)', () => {
  // Folgt media.json: aus = nichts im HTML (Standard), an = Schaltfläche, Island und CSS.
  // Im modernen Design ebenso; dort öffnet die Lupe im Kopf das Overlay.
  const site = (mediaJson as { site?: { cmdPalette?: boolean } }).site;
  const on = site?.cmdPalette === true;
  it.each(['index.html', 'en/index.html'])('%s entspricht dem Schalter aus media.json', (file) => {
    const html = read(file);
    if (on) {
      expect(html).toContain('class="cmdk-trigger"');
      expect(html).toContain('.cmdk-backdrop');
      expect(html).toMatch(/component-url="\/_astro\/CommandPalette\.[^"]+\.js"/);
      // Das Overlay selbst lädt erst beim Öffnen: nicht im HTML.
      expect(html).not.toContain('class="cmdk-dialog"');
      if (MODERN) expect(html).toMatch(/id="mh-focus-search"[^>]*aria-haspopup="dialog"/);
    } else {
      expect(html).not.toContain('cmdk');
      expect(html).not.toContain('CommandPalette');
    }
  });
});

describe('Dropzone im Hero (Admin > Layout > Dropzone)', () => {
  // Folgt media.json: aus = nichts im HTML (Standard); an (nur modernes Design) = Box mit
  // „Datei wählen“ im Hero, Island und CSS. Das Ergebnis entsteht erst im Browser.
  const site = (mediaJson as { site?: { dropzone?: boolean } }).site;
  const on = site?.dropzone === true && MODERN;
  it.each(['index.html', 'en/index.html'])('%s entspricht dem Schalter aus media.json', (file) => {
    const html = read(file);
    if (on) {
      expect(html).toContain('id="kdz-input"');
      expect(html).toContain('.kdz-panel');
      expect(html).toMatch(/component-url="\/_astro\/HeroDropzone\.[^"]+\.js"/);
      expect(html).not.toContain('class="kdz-panel"');
      // Box steht hinter dem Hero-Titel (LCP bleibt der Titel).
      expect(html.indexOf('mh-title')).toBeLessThan(html.indexOf('kdz-input'));
    } else {
      expect(html).not.toContain('kdz-');
      expect(html).not.toContain('HeroDropzone');
    }
  });
});

describe('Workflow-Ketten (Admin > Layout > Workflows)', () => {
  // Folgt media.json: aus = nichts im HTML (Standard), an = Abschnitt mit Ketten und CSS.
  const site = (mediaJson as { site?: { workflows?: boolean } }).site;
  const on = site?.workflows === true && !MODERN;
  it.each(['index.html', 'en/index.html'])('%s entspricht dem Schalter aus media.json', (file) => {
    const html = read(file);
    if (on) {
      expect(html).toContain('id="workflows"');
      expect(html).toContain('.wf-card');
      const chains = html.match(/<li class="wf-card"/g) ?? [];
      expect(chains.length).toBeGreaterThan(0);
      // Jeder Schritt verlinkt auf ein Tool.
      const links = [...html.matchAll(/<li class="wf-step"><a href="([^"]+)"/g)].map((m) => m[1]);
      expect(links.length).toBeGreaterThanOrEqual(chains.length * 2);
      for (const href of links) expect(href).toMatch(/^https:\/\/kodinitools\.com\//);
    } else {
      expect(html).not.toContain('workflows');
      expect(html).not.toContain('wf-card');
    }
  });
});

describe('Modernes Design (Admin > Layout > Seiten-Layout)', () => {
  // Folgt media.json: nur mit Kompakt-Layout und Schalter an trägt #app data-design="modern".
  const site = (mediaJson as { site?: { homeLayout?: string; modernDesign?: boolean } }).site;
  const on = site?.homeLayout === 'compact' && site?.modernDesign === true;
  it.each(['index.html', 'en/index.html'])('%s entspricht dem Schalter aus media.json', (file) => {
    const html = read(file);
    if (on) {
      expect(html).toContain('data-design="modern"');
      expect(html).toContain("#app[data-design='modern']");
      // Hero-Titel steht direkt im HTML.
      expect(html).toMatch(/<h1 class="mh-title hero-title"[^>]*>[^<]*\w[\s\S]*?<\/h1>/);
      // Neue Startseite: Kopfzeile, Suche, Reiter und Kartenraster.
      for (const id of ['mh-navlinks', 'mh-search', 'mh-grid', 'mh-show-all']) {
        expect(html).toContain(`id="${id}"`);
      }
      // Hero ohne Knöpfe „Jetzt starten“ / „Alle Tools“ (27.11.2026).
      expect(html).not.toContain('mh-hero-buttons');
      // Reiter scrollen zu den Karten; Deckstreifen hinter der klebenden Suche (27.11.2026).
      expect(html).toContain('class="mh-search-band"');
      expect(html).toMatch(
        /setCat\(b\.getAttribute\('data-cat'\), false\);\s*root\.scrollIntoView\(/,
      );
      // Keine doppelten IDs (Sprite-Symbole dürfen Bedienelementen nicht die ID nehmen).
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
      // Alte Sprungziele (#audio-tools usw.) bleiben erreichbar.
      for (const id of ['audio-tools', 'image-tools', 'diverse-tools']) {
        expect(html).toContain(`id="${id}"`);
      }
      // Hero-Bild statt 3D-Kachel (Standard an; aus nur mit site.modernHeroImage === false).
      const pic = (site as { modernHeroImage?: boolean } | undefined)?.modernHeroImage !== false;
      if (pic) {
        expect(html).toMatch(/<img class="mh-hero-pic"[^>]*srcset="[^"]*kodini-hub-640\.webp 640w/);
        expect(html).toContain('mh-hero-grid--pic');
        expect(html).not.toContain('class="mh-tile-img"');
        for (const w of [640, 960, 1280]) {
          expect(existsSync(join(DIST, `image/home/hero/kodini-hub-${w}.webp`))).toBe(true);
        }
      } else {
        expect(html).toContain('class="mh-tile-img"');
      }
      // Navigation: Blog, Galerie, FAQ in dieser Reihenfolge; jede Karte verlinkt ein Tool.
      const nav = /<nav[^>]*id="mh-navlinks"[\s\S]*?<\/nav>/.exec(html)?.[0] ?? '';
      const blog = nav.indexOf('/blog/');
      const gallery = nav.indexOf('bildergalerie');
      expect(blog).toBeGreaterThan(-1);
      expect(gallery).toBeGreaterThan(blog);
      expect(nav.indexOf('/faq/')).toBeGreaterThan(gallery);
      // Fußzeile: Seiten-Links (Blog, FAQ, Über mich, Spenden …) und Rechtliches.
      const en = file.startsWith('en/');
      const footer = /<footer class="mh-footer">[\s\S]*?<\/footer>/.exec(html)?.[0] ?? '';
      for (const href of en
        ? ['/en/blog/', '/en/faq/', '/en/about/', '/en/donate/', '/en/legal-notice/']
        : ['/blog/', '/faq/', '/ueber-mich/', '/spenden/', '/impressum/']) {
        expect(footer).toContain(`href="${href}"`);
      }
      expect(footer).toContain('bildergalerie');
      expect(footer).toContain('datenschutz');
      expect(footer).toContain('kontaktformular');
      const cards = [...html.matchAll(/<a href="([^"]+)" class="mh-card-link"/g)];
      // Kein Knopf in einem Link: der Merk-Knopf steht neben dem Karten-Link.
      expect(html).not.toMatch(/<a [^>]*class="mh-card-link"(?:(?!<\/a>)[\s\S])*fav-btn/);
      expect(cards.length).toBeGreaterThan(10);
      for (const [, href] of cards) expect(href).toMatch(/^https:\/\/kodinitools\.com\//);
      // Vorstellungsvideo: Vorschau zwischen Raster und Info-Konsole, vor dem Klick nur ein Link.
      const lang = file.startsWith('en/') ? 'en' : 'de';
      const video = /<figure class="mh-video">[\s\S]*?<\/figure>/.exec(html)?.[0] ?? '';
      expect(video).toContain('href="https://youtu.be/cGShny9WY0o"');
      // Bild lädt erst kurz vor dem Sichtbereich (LCP); ohne JavaScript über <noscript>.
      const pre = video.replace(/<noscript>[\s\S]*?<\/noscript>/, '');
      expect(pre).toContain('data-src="');
      expect(pre).not.toMatch(/ src(?:set)?="/);
      const pics = [...video.matchAll(/\/image\/home\/video-[\w-]+\.webp/g)].map((m) => m[0]);
      expect(new Set(pics).size).toBe(2);
      for (const pic of pics) {
        expect(pic).toContain(`-${lang}-`);
        expect(existsSync(join(DIST, pic))).toBe(true);
      }
      expect(html).not.toMatch(
        /<iframe|i\.ytimg\.com|(?:src|href)="[^"]*youtube(?:-nocookie)?\.com\/embed/,
      );
      expect(html.indexOf('id="mh-show-all"')).toBeLessThan(html.indexOf('class="mh-video"'));
      expect(html.indexOf('class="mh-video"')).toBeLessThan(html.indexOf('id="mh-how-title"'));
    } else {
      expect(html).not.toContain('data-design=');
      expect(html).not.toContain("data-design='modern'");
      expect(html).not.toContain('data-feature=');
    }
  });
});
