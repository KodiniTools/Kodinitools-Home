// Astro-Integration: erzeugt nach dem Build die englischen SSI-Partials
// dist/partials/nav.en.html und dist/partials/footer.en.html aus den deutschen
// Quellen public/partials/nav.html und footer.html.
//
// Hintergrund: Die Tool-Seiten binden Navigation und Footer per SSI ein. Bisher gab
// es die Partials nur auf Deutsch; unter ?lang=en stand im ausgelieferten HTML eine
// deutsche Navigation, die erst JavaScript übersetzte. nginx wählt jetzt bei
// ?lang=en die *.en.html-Fassung (Anleitung: docs/SSI_PARTIALS_EN.md).
//
// Einträge und Bezeichnungen der Navigation kommen aus src/content/navigation.ts
// (syncNav schreibt sie in die markierten Abschnitte von nav.html); der Footer hat
// seine Texte in FOOTER_TRANSLATIONS. Fehlt eine englische Übersetzung, bricht der
// Build ab, statt still eine gemischte Seite auszuliefern.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import type { AstroIntegration } from 'astro';
import { NAV_ARIA, NAV_GROUPS, NAV_PAGES, navUrl } from './src/content/navigation';

type Dict = Record<string, string>;

const SITE = 'https://kodinitools.com/';

/** Tabelle einer Sprache aus `var <name> = { de: {...}, en: {...} };` im Inline-Script lesen. */
export function readTranslations(html: string, name: string, lang: 'de' | 'en' = 'en'): Dict {
  const m = new RegExp(`var ${name} = (\\{[\\s\\S]*?\\n\\s*\\});`).exec(html);
  if (!m) throw new Error(`${name} nicht gefunden`);
  // Eigene, versionierte Datei aus dem Repo: Objektliteral ohne Funktionsaufrufe.
  const table = runInNewContext(`(${m[1]})`, {}) as { de?: Dict; en?: Dict };
  const dict = table[lang];
  if (!dict) throw new Error(`${name}.${lang} fehlt`);
  return dict;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(text: string): string {
  return escapeHtml(text).replace(/"/g, '&quot;');
}

function attr(tag: string, name: string): string | undefined {
  return new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
}

function setAttr(tag: string, name: string, value: string): string {
  const re = new RegExp(`(\\s${name}=")[^"]*(")`);
  return re.test(tag) ? tag.replace(re, `$1${escapeAttr(value)}$2`) : tag;
}

function need(t: Dict, key: string, where: string): string {
  const v = t[key];
  if (!v) throw new Error(`Englische Übersetzung fehlt: ${key} (${where})`);
  return v;
}

/**
 * Wandelt ein deutsches Partial in die englische Fassung um:
 * - Text von Elementen mit data-i18n, aria-label mit data-i18n-aria, href mit data-i18n-href
 * - href = data-href-en, sonst Links auf kodinitools.com mit ?lang=en
 * - feste aria-labels (Fallbacks), DEFAULT_LANG im Script auf 'en'
 */
export function localizePartial(
  html: string,
  t: Dict,
  where: string,
  fixedAria: Record<string, string> = {},
): string {
  // 1. Text der data-i18n-Elemente (nur reine Textknoten ohne verschachtelte Tags)
  let out = html.replace(
    /(<([a-z]+)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g,
    (_all, open: string, _tag: string, key: string, _text: string, close: string) =>
      `${open}${escapeHtml(need(t, key, where))}${close}`,
  );

  // 2. Attribute in jedem öffnenden Tag
  out = out.replace(/<(a|nav|button|div|footer)\b[^>]*>/g, (tag) => {
    let next = tag;
    const ariaKey = attr(tag, 'data-i18n-aria');
    if (ariaKey) next = setAttr(next, 'aria-label', need(t, ariaKey, where));
    for (const [de, key] of Object.entries(fixedAria)) {
      if (attr(next, 'aria-label') === de) next = setAttr(next, 'aria-label', need(t, key, where));
    }
    if (!tag.startsWith('<a')) return next;

    const hrefKey = attr(tag, 'data-i18n-href');
    const hrefEn = attr(tag, 'data-href-en');
    const href = attr(tag, 'href');
    if (hrefKey) next = setAttr(next, 'href', need(t, hrefKey, where));
    else if (hrefEn) next = setAttr(next, 'href', hrefEn);
    else if (href?.startsWith(SITE)) {
      next = setAttr(next, 'href', `${href.replace(/\?lang=[a-z]+$/, '')}?lang=en`);
    }
    return next;
  });

  // 3. Standardsprache des Inline-Scripts
  const defaults = out.match(/var DEFAULT_LANG = 'de';/g) ?? [];
  if (defaults.length !== 1) {
    throw new Error(`DEFAULT_LANG in ${where}: ${defaults.length}× gefunden, erwartet 1×`);
  }
  out = out.replace("var DEFAULT_LANG = 'de';", "var DEFAULT_LANG = 'en';");

  return `<!-- ERZEUGT beim Build aus ${where} (partials-en-integration.ts), nicht von Hand bearbeiten -->\n${out}`;
}

const NAV_LINKS_START =
  '<!-- NAV-LINKS:START erzeugt aus src/content/navigation.ts (npm run nav), nicht von Hand bearbeiten -->';
const NAV_LINKS_END = '<!-- NAV-LINKS:END -->';
const NAV_TABLE_RE = /var NAV_TRANSLATIONS = \{[\s\S]*?\n\s*\};/;

/** Dropdowns und Hauptpunkte des Partials aus src/content/navigation.ts (deutsche Fassung). */
export function renderNavLinks(): string {
  const i = (n: number) => ' '.repeat(n);
  const out: string[] = [];
  for (const group of NAV_GROUPS) {
    out.push(
      `${i(12)}<!-- ${group.label.de} Dropdown -->`,
      `${i(12)}<div class="global-nav-item global-nav-dropdown">`,
      `${i(16)}<button class="global-nav-dropdown-toggle" type="button" aria-haspopup="true" aria-expanded="false">`,
      `${i(20)}<span data-i18n="${group.key}">${escapeHtml(group.label.de)}</span>`,
      `${i(20)}<span class="global-nav-dropdown-arrow">&#9660;</span>`,
      `${i(16)}</button>`,
      `${i(16)}<div class="global-nav-dropdown-menu" role="menu">`,
      ...group.tools.map(
        (tool) =>
          `${i(20)}<a href="${navUrl(tool.path)}" class="global-nav-dropdown-item" role="menuitem" data-i18n="${tool.key}">${escapeHtml(tool.label.de)}</a>`,
      ),
      `${i(16)}</div>`,
      `${i(12)}</div>`,
      '',
    );
  }
  for (const page of NAV_PAGES) {
    if (page.homeOnly) continue;
    const href =
      typeof page.path === 'string'
        ? `href="${navUrl(page.path)}"`
        : `href="${navUrl(page.path.de)}" data-href-de="${navUrl(page.path.de)}" data-href-en="${navUrl(page.path.en)}"`;
    out.push(
      `${i(12)}<div class="global-nav-item">`,
      `${i(16)}<a ${href} class="global-nav-link" data-i18n="${page.key}">${escapeHtml(page.label.de)}</a>`,
      `${i(12)}</div>`,
      '',
    );
  }
  return out.join('\n');
}

/** `var NAV_TRANSLATIONS = {...};` des Partial-Scripts aus src/content/navigation.ts. */
export function renderNavTranslations(): string {
  const entries: [string, Record<'de' | 'en', string>][] = [
    ...NAV_GROUPS.map((g) => [g.key, g.label] as [string, Record<'de' | 'en', string>]),
    ...NAV_PAGES.filter((p) => !p.homeOnly).map(
      (p) => [p.key, p.label] as [string, Record<'de' | 'en', string>],
    ),
    ...NAV_GROUPS.flatMap((g) =>
      g.tools.map((t) => [t.key, t.label] as [string, Record<'de' | 'en', string>]),
    ),
    ...Object.entries(NAV_ARIA),
  ];
  const quote = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const table = (lang: 'de' | 'en') =>
    entries.map(([key, label]) => `            ${quote(key)}: ${quote(label[lang])}`).join(',\n');
  return `var NAV_TRANSLATIONS = {\n        de: {\n${table('de')}\n        },\n        en: {\n${table('en')}\n        }\n    };`;
}

/**
 * Setzt die erzeugten Abschnitte (Links, Übersetzungstabelle) in das deutsche Partial ein.
 * Alles andere (Styles, Marke, Schalter, Script) bleibt handgepflegt.
 */
const NAV_LANG_START =
  '/* NAV-LANG:START erzeugt aus src/styles/nav-lang-switcher.css (npm run nav), nicht von Hand bearbeiten */';
const NAV_LANG_END = '/* NAV-LANG:END */';

/** Zentrale Sprachumschalter-Regeln (eine Quelle für Partial und GlobalNav.astro). */
export function navLangCss(): string {
  return readFileSync(resolve('src/styles/nav-lang-switcher.css'), 'utf-8').trimEnd();
}

function syncNavLang(navDe: string): string {
  const start = navDe.indexOf(NAV_LANG_START);
  const end = navDe.indexOf(NAV_LANG_END);
  if (start < 0 || end < start) throw new Error('NAV-LANG-Marken fehlen in partials/nav.html');
  return `${navDe.slice(0, start + NAV_LANG_START.length)}\n${navLangCss()}\n${navDe.slice(end)}`;
}

export function syncNav(navDe: string): string {
  navDe = syncNavLang(navDe);
  const start = navDe.indexOf(NAV_LINKS_START);
  const end = navDe.indexOf(NAV_LINKS_END);
  if (start < 0 || end < start) throw new Error('NAV-LINKS-Marken fehlen in partials/nav.html');
  if (!NAV_TABLE_RE.test(navDe)) throw new Error('NAV_TRANSLATIONS fehlt in partials/nav.html');
  const head = navDe.slice(0, start + NAV_LINKS_START.length);
  const tail = navDe.slice(end);
  return `${head}\n${renderNavLinks()}\n            ${tail}`.replace(NAV_TABLE_RE, () =>
    renderNavTranslations(),
  );
}

export function buildNavEn(navDe: string): string {
  const t = readTranslations(navDe, 'NAV_TRANSLATIONS');
  return localizePartial(navDe, t, 'partials/nav.html', {
    Hauptnavigation: 'aria.mainNav',
    'Menü öffnen': 'aria.menuOpen',
  });
}

export function buildFooterEn(footerDe: string): string {
  const t = readTranslations(footerDe, 'FOOTER_TRANSLATIONS');
  return localizePartial(footerDe, t, 'partials/footer.html');
}

export default function partialsEnIntegration(): AstroIntegration {
  return {
    name: 'kodini-partials-en',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const srcDir = resolve('public/partials');
        const targetDir = join(outDir, 'partials');
        if (!existsSync(join(srcDir, 'nav.html'))) return;
        mkdirSync(targetDir, { recursive: true });
        // nav.html immer frisch aus src/content/navigation.ts (auch wenn die eingecheckte
        // Datei einmal nicht nachgezogen wurde), nav.en.html daraus.
        const navDe = syncNav(readFileSync(join(srcDir, 'nav.html'), 'utf-8'));
        writeFileSync(join(targetDir, 'nav.html'), navDe);
        writeFileSync(join(targetDir, 'nav.en.html'), buildNavEn(navDe));
        const footerDe = readFileSync(join(srcDir, 'footer.html'), 'utf-8');
        writeFileSync(join(targetDir, 'footer.en.html'), buildFooterEn(footerDe));
        logger.info('partials/nav.html, nav.en.html und footer.en.html erzeugt');
      },
    },
  };
}
