import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Konsolen-Look der Blog-Übersicht: Regeln, die bei späteren Änderungen leicht verloren gehen.
const source = readFileSync(
  new URL('../../src/components/pages/BlogIndexPage.astro', import.meta.url),
  'utf8',
);
const css = source.slice(source.indexOf('<style>'), source.indexOf('</style>'));
/** Deklarationen der ersten Regel mit genau diesem Selektor. */
const rule = (selector: string): string => {
  const start = css.indexOf(`\n    ${selector} {`);
  expect(start, `Regel ${selector} fehlt`).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf('}', start));
};

describe('Blog-Übersicht im Konsolen-Look', () => {
  it('kommt ohne Weichzeichner aus (Performance-Regel)', () => {
    expect(css).not.toMatch(/backdrop-filter|blur\(/);
  });

  it('zeichnet Gerät, Metallplatte und Module mit den Konsolen-Werten', () => {
    expect(rule('.blog-panel')).toContain('var(--eq-console-bg)');
    expect(rule('.blog-index-header')).toContain('var(--eq-metal-plate)');
    expect(rule('.blog-toolbar')).toContain('var(--eq-screen-bg)');
    expect(css).toMatch(/\.blog-card,\s*\.blog-featured-card \{[^}]*var\(--eq-screen-bg\)/);
  });

  it('Goldknopf: hell weisse Schrift nur mit geschlossener Kontur, dunkel dunkle Schrift', () => {
    const light = rule('.blog-index-main');
    const dark = rule('[data-theme="dark"] .blog-index-main');
    expect(light).toContain('--eq-on-knob: #ffffff');
    const contour = light.slice(
      light.indexOf('--eq-on-knob-contour'),
      light.indexOf('--eq-on-knob-icon'),
    );
    expect(contour.match(/#4a2f0a/g)).toHaveLength(8);
    expect(dark).toContain('--eq-on-knob: #2a1a04');
    expect(dark).toContain('--eq-on-knob-contour: none');
    expect(rule('.blog-top-btn')).toContain('text-shadow: var(--eq-on-knob-contour)');
  });

  it('zeigt den Tastaturfokus an Suche, Karten und Knopf', () => {
    for (const selector of ['.blog-search-input:focus-visible', '.blog-top-btn:focus-visible']) {
      expect(rule(selector)).toContain('outline: 2px solid var(--eq-focus)');
    }
    expect(css).toMatch(
      /\.blog-featured-card:focus-visible \{[^}]*outline: 2px solid var\(--eq-focus\)/,
    );
    expect(css).not.toMatch(/outline: none/);
  });

  it('verwendet nur Schriftstärke 400', () => {
    expect(css.match(/font-weight: (\d+)/g)?.every((w) => w.endsWith('400'))).toBe(true);
  });
});
