// Startseite (DE) spricht durchgehend mit „du“; Formate auf Karten sind mit „ · “ getrennt.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { HOME_UI } from '../../src/i18n/home-ui';
import de from '../../src/locales/de.json';
import deOverrides from '../../src/content/overrides.de.json';
import enOverrides from '../../src/content/overrides.en.json';

const SIE = /\b(Sie|Ihre?[nmrs]?|Ihnen)\b/;

function strings(o: unknown): string[] {
  if (typeof o === 'string') return [o];
  if (Array.isArray(o)) return o.flatMap(strings);
  if (o && typeof o === 'object') return Object.values(o).flatMap(strings);
  return [];
}

describe('Startseite Du-Form', () => {
  it('feste UI-Texte (Modern, Workflows, Suche, Dropzone) ohne Sie-Form', () => {
    const { modern, workflows, palette, dropzone } = HOME_UI.de;
    for (const s of strings({ modern, workflows, palette, dropzone })) expect(s).not.toMatch(SIE);
  });

  it('Karten, Hero und Suche (Locale + Admin-Overrides) ohne Sie-Form', () => {
    const parts = [de.hero, de.search, de.tools, de.imageTools, de.diverseTools, deOverrides];
    for (const s of strings(parts)) expect(s).not.toMatch(SIE);
  });

  it('Abschnitt „So arbeitet KodiniTools“ hat drei Punkte in beiden Sprachen', () => {
    expect(HOME_UI.de.modern.how.items).toHaveLength(3);
    expect(HOME_UI.en.modern.how.items).toHaveLength(3);
  });
});

describe('Karten-Formate', () => {
  it('zweite Titelzeile trennt Formate mit „ · “ statt Bindestrich oder Komma', () => {
    for (const o of [deOverrides, enOverrides]) {
      for (const sec of ['tools', 'imageTools', 'diverseTools'] as const) {
        for (const v of Object.values(o[sec] as Record<string, unknown>)) {
          const title = (v as { title?: string })?.title ?? '';
          const sub = title.split('\n')[1];
          if (!sub || !/^[a-z0-9]+[-,]/.test(sub)) continue;
          throw new Error(`Alte Trennung: ${title}`);
        }
      }
    }
  });

  it('Bildkonverter ohne heif, Wiedergabelisten-Generator m3u · xspf · json', () => {
    expect(deOverrides.imageTools.imageConverter.title).toBe(
      'Bildkonverter\npng · jpeg · webp · pdf · svg · gif · tiff',
    );
    expect(deOverrides.tools.playlistGenerator.title).toBe(
      'Wiedergabelisten-Generator\nm3u · xspf · json',
    );
    expect(deOverrides.imageTools.batchImageEditor.title.split('\n')[0]).toBe(
      'Bildserie bearbeiten',
    );
  });
});

describe('Info-Konsole „So arbeitet KodiniTools“', () => {
  const src = readFileSync(
    new URL('../../src/components/ModernHome.astro', import.meta.url),
    'utf8',
  );

  it('steckt mittig in einer Konsole mit Metallplatte, Punkte per <details> aufklappbar', () => {
    expect(src).toContain('<div class="mh-console">');
    expect(src).toContain('<div class="mh-console-plate">');
    expect(src).toContain('<details class="mh-acc">');
    expect(src).toMatch(/<summary>\s*<h3>\{it\.title\}<\/h3>\s*<\/summary>/);
  });

  it('auch „Beliebte Online-Werkzeuge“ ist aufklappbar, Titel bleibt h2', () => {
    expect(src).toMatch(/<summary>\s*<h2 id="mh-popular-title">/);
  });
});

describe('Kopfleiste und Hero (Kodini 16.12.2026)', () => {
  const css = readFileSync(
    new URL('../../src/styles/parts/home-modern.css', import.meta.url),
    'utf8',
  );

  it('Mond im hellen Modus sichtbar (nicht ausgeblendet), Schalter mit 44-px-Trefferfläche', () => {
    expect(css).not.toMatch(/\.mh-moon \{\s*opacity: 0;/);
    expect(css).toMatch(/\.mh-switch::after \{[^}]*inset: -7px -2px;/);
  });

  it('Untertitel mittig mit hellgoldenem Rahmen', () => {
    expect(css).toMatch(/\.mh-lead \{[^}]*text-align: center;[^}]*border: 1px solid/);
  });
});
