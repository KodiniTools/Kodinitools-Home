import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Gefüllte Buttons (Hellgold): eine Klasse (.kt-btn-gold) mit Werten aus tokens.json.
// Kontraste der Tokens prüft tokens.spec.ts; hier geht es um Einbindung und Verwendung.
const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('../../src/styles/parts/buttons.css');

const PAGES: ReadonlyArray<[string, string]> = [
  ['../../src/components/ModernHome.astro', 'mh-all kt-btn-gold'],
  ['../../src/components/ModernHome.astro', '<button type="submit" class="kt-btn-gold">'],
  ['../../src/components/pages/FaqPage.astro', 'faq-back-btn kt-btn-gold'],
  ['../../src/components/pages/AboutPage.astro', 'about-back-btn kt-btn-gold'],
  ['../../src/components/pages/ImprintPage.astro', 'imprint-back-btn kt-btn-gold'],
  ['../../src/components/pages/DonatePage.astro', 'donate-btn kt-btn-gold'],
  ['../../src/components/pages/DonatePage.astro', 'donate-back-btn kt-btn-gold'],
  ['../../src/pages/404.astro', 'back-btn kt-btn-gold'],
];

describe('Gefüllte Buttons (.kt-btn-gold)', () => {
  it('ist in global.css eingebunden', () => {
    expect(read('../../src/styles/global.css')).toContain("@import './parts/buttons.css';");
  });

  it('nutzt nur Tokens, keine festen Farben', () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(rules).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    for (const token of [
      '--btn-gold-bg',
      '--btn-gold-bg-hover',
      '--btn-gold-bg-active',
      '--btn-gold-text',
      '--btn-gold-contour',
      '--btn-gold-icon-contour',
      '--btn-gold-border',
      '--btn-gold-focus',
      '--btn-gold-disabled-bg',
      '--btn-gold-disabled-text',
      '--btn-gold-disabled-border',
    ]) {
      expect(css).toContain(`var(${token})`);
    }
  });

  it('hat sichtbaren Fokus, Deaktiviert-Zustand und Kontrastmodus', () => {
    expect(css).toMatch(/:focus-visible[^{]*\{[^}]*outline: 3px solid var\(--btn-gold-focus\)/);
    expect(css).toMatch(/\.kt-btn-gold:disabled,\n\.kt-btn-gold\[aria-disabled='true'\]/);
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).not.toMatch(/outline: none/);
  });

  it.each(PAGES)('%s verwendet die Klasse (%s)', (file, needle) => {
    expect(read(file)).toContain(needle);
  });

  it('Komponenten setzen keine eigenen Button-Farben mehr', () => {
    const modern = read('../../src/styles/parts/home-modern.css');
    expect(modern).not.toMatch(/--md-cta-grad|--md-on-cta|--md-cta-fill/);
    for (const [file] of PAGES.filter(([f]) => !f.includes('ModernHome'))) {
      const src = read(file);
      expect(src, file).not.toMatch(/\.(faq|about|imprint|donate)-back-btn \{[^}]*background/);
      expect(src, file).not.toMatch(/\n {4}\.back-btn \{[^}]*background/);
    }
  });
});
