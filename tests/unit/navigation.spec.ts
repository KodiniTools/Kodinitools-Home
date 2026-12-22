/**
 * Gemeinsame Datenquelle der Navigation (src/content/navigation.ts): GlobalNav.astro
 * und das SSI-Partial public/partials/nav.html führen dieselben Einträge.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  NAV_ARIA,
  NAV_GROUPS,
  NAV_PAGES,
  isLocalPage,
  navPagePairs,
  navUrl,
} from '../../src/content/navigation';
import { buildNavEn, readTranslations, syncNav } from '../../partials-en-integration';

const read = (path: string) => readFileSync(resolve(path), 'utf-8');
const partial = read('public/partials/nav.html');
const tools = NAV_GROUPS.flatMap((g) => g.tools);

describe('navigation.ts', () => {
  it('hat eindeutige Schlüssel und Pfade, alle Texte in beiden Sprachen', () => {
    const entries = [...NAV_GROUPS, ...tools, ...NAV_PAGES];
    const keys = entries.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
    const paths = tools.map((t) => t.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const e of [...entries, ...Object.values(NAV_ARIA).map((label) => ({ label }))]) {
      expect(e.label.de.trim()).not.toBe('');
      expect(e.label.en.trim()).not.toBe('');
    }
    for (const p of paths) expect(p).toMatch(/^\/[\w-]+\/$/);
  });

  it('liefert die Seiten-Paare für den Sprachumschalter', () => {
    expect(navPagePairs()).toEqual({
      '/': '/en/',
      '/blog/': '/en/blog/',
      '/tutorials/': '/en/tutorials/',
      '/faq/': '/en/faq/',
      '/ueber-mich/': '/en/about/',
      '/spenden/': '/en/donate/',
    });
  });
});

describe('public/partials/nav.html', () => {
  it('ist aus navigation.ts erzeugt (sonst: npm run nav)', () => {
    expect(syncNav(partial) === partial, 'nav.html weicht ab: npm run nav ausführen').toBe(true);
  });

  it('führt jedes Tool mit Link und beiden Übersetzungen', () => {
    const de = readTranslations(partial, 'NAV_TRANSLATIONS', 'de');
    const en = readTranslations(partial, 'NAV_TRANSLATIONS', 'en');
    for (const tool of tools) {
      expect(partial).toContain(
        `<a href="${navUrl(tool.path)}" class="global-nav-dropdown-item" role="menuitem" data-i18n="${tool.key}">${tool.label.de}</a>`,
      );
      expect(de[tool.key]).toBe(tool.label.de);
      expect(en[tool.key]).toBe(tool.label.en);
    }
  });

  it('lässt Seiten aus, die nur zur Navigation dieser Website gehören', () => {
    for (const page of NAV_PAGES) {
      const listed = partial.includes(`data-i18n="${page.key}"`);
      expect(listed, page.key).toBe(!page.homeOnly);
    }
  });

  it('neuer Eintrag in den Daten erscheint in nav.html und nav.en.html', () => {
    const marker = 'data-i18n="nav.pdfEditor">PDF-Editor</a>';
    const stale = partial
      .replace(marker, 'data-i18n="nav.pdfEditor">Alt</a>')
      .replace("'nav.pdfEditor': 'PDF Editor'", "'nav.pdfEditor': 'Old'");
    const synced = syncNav(stale);
    expect(synced).toBe(partial);
    expect(buildNavEn(synced)).toContain(
      '<a href="https://kodinitools.com/pdf-editor/?lang=en" class="global-nav-dropdown-item" role="menuitem" data-i18n="nav.pdfEditor">PDF Editor</a>',
    );
  });

  it('meldet fehlende Marken', () => {
    expect(() => syncNav(partial.replace('<!-- NAV-LINKS:END -->', ''))).toThrow(/NAV-LINKS/);
  });
});

describe('GlobalNav.astro', () => {
  it('rendert aus navigation.ts und führt keine eigene Liste', () => {
    const nav = read('src/components/GlobalNav.astro');
    expect(nav).toContain("from '../content/navigation'");
    expect(nav).toContain('NAV_GROUPS.map');
    expect(nav).not.toMatch(/https:\/\/kodinitools\.com\/[\w-]+\//);
    for (const page of NAV_PAGES) if (isLocalPage(page)) expect(page.path.en).toMatch(/^\/en\//);
  });
});
