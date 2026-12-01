// Astro-Integration: erzeugt nach dem Build die englischen SSI-Partials
// dist/partials/nav.en.html und dist/partials/footer.en.html aus den deutschen
// Quellen public/partials/nav.html und footer.html.
//
// Hintergrund: Die Tool-Seiten binden Navigation und Footer per SSI ein. Bisher gab
// es die Partials nur auf Deutsch; unter ?lang=en stand im ausgelieferten HTML eine
// deutsche Navigation, die erst JavaScript übersetzte. nginx wählt jetzt bei
// ?lang=en die *.en.html-Fassung (Anleitung: docs/SSI_PARTIALS_EN.md).
//
// Einzige Quelle bleiben die deutschen Dateien samt ihren Übersetzungstabellen
// (NAV_TRANSLATIONS / FOOTER_TRANSLATIONS). Fehlt eine englische Übersetzung, bricht
// der Build ab, statt still eine gemischte Seite auszuliefern.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import type { AstroIntegration } from 'astro';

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
        const jobs: [string, (html: string) => string][] = [
          ['nav', buildNavEn],
          ['footer', buildFooterEn],
        ];
        for (const [name, build] of jobs) {
          const de = readFileSync(join(srcDir, `${name}.html`), 'utf-8');
          writeFileSync(join(targetDir, `${name}.en.html`), build(de));
        }
        logger.info('partials/nav.en.html und partials/footer.en.html erzeugt');
      },
    },
  };
}
