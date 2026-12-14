/**
 * Sprachumschalter der globalen Navigation: eine Quelle (src/styles/nav-lang-switcher.css)
 * für das SSI-Partial (alle Tool-Seiten) und GlobalNav.astro (Home-Seiten).
 * Vorgabe 14.12.2026: aktiv Hellgold; hell weisse Schrift + Kontur #2a1a04, Rahmen #7a5218;
 * dunkel Schrift #2a1a04 ohne Kontur.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildNavEn, navLangCss, syncNav } from '../../partials-en-integration';

const read = (path: string) => readFileSync(resolve(path), 'utf-8');
const css = navLangCss();
const partial = read('public/partials/nav.html');

describe('Sprachumschalter (zentral)', () => {
  it('steht unverändert im eingecheckten Partial (npm run nav)', () => {
    expect(partial).toContain(css);
    expect(syncNav(partial)).toBe(partial);
  });

  it('gilt auch im englischen Partial', () => {
    expect(buildNavEn(syncNav(partial))).toContain(css);
  });

  it('hat die Hellgold-Werte für hell und dunkel', () => {
    const [light, dark] = css.split('html[data-theme="dark"]');
    expect(light).toMatch(/--kt-nav-gold-text: #ffffff/);
    expect(light).toMatch(/--kt-nav-gold-border: #7a5218/);
    expect(light).toMatch(/--kt-nav-gold-ink: #2a1a04/);
    expect(light).toMatch(/--kt-nav-gold-1: #f7e8c9;[\s\S]*--kt-nav-gold-3: #dcba85/);
    expect(dark).toMatch(/--kt-nav-gold-text: #2a1a04/);
    expect(dark).toMatch(/--kt-nav-gold-contour: none/);
    expect(dark).toMatch(/--kt-nav-gold-1: #f1deba;[\s\S]*--kt-nav-gold-3: #d3ab6f/);
  });

  it('setzt jede Regel mit hoher Spezifität und !important (Tools können nicht überschreiben)', () => {
    const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, sel]) => sel.includes('.global-nav-lang-'))
      .map(([, sel, body]) => ({ sel: sel.trim(), body }));
    expect(rules.length).toBeGreaterThan(5);
    for (const { sel, body } of rules) {
      expect(sel).toContain(
        'nav#kt-global-nav#kt-global-nav#kt-global-nav#kt-global-nav.global-nav',
      );
      for (const decl of body
        .split(';')
        .map((d) => d.trim())
        .filter(Boolean)) {
        expect(decl).toMatch(/!important$/);
      }
    }
  });

  it('Partial und GlobalNav.astro tragen die Kennung und binden die Regeln ein', () => {
    expect(partial).toContain('<nav id="kt-global-nav" class="global-nav');
    const astro = read('src/components/GlobalNav.astro');
    expect(astro).toContain('<nav id="kt-global-nav" class="global-nav');
    expect(astro).toContain("import '../styles/nav-lang-switcher.css'");
    expect(astro).not.toMatch(/\.global-nav-lang-btn[^{]*\{/);
  });
});
