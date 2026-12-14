import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { splitArticleHead } from '../../src/content/articleHead';

// Konsolen-Look des ganzen Blogs: gemeinsame Werte (blog-console.css) und Artikel-Layout.
const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const consoleCss = read('../../src/styles/blog-console.css');
const layout = read('../../src/layouts/BlogArticleLayout.astro');
const layoutCss = layout.slice(layout.indexOf('<style is:global>'), layout.indexOf('</style>'));

/** Deklarationen des ersten Blocks, dessen Selektor mit `selector` beginnt. */
const block = (css: string, selector: string): string => {
  const start = css.indexOf(`${selector}`);
  expect(start, `Block ${selector} fehlt`).toBeGreaterThan(-1);
  return css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start));
};
const light = block(consoleCss, '.blog-index-main,\n.blog-main {');
const dark = block(consoleCss, "[data-theme='dark'] .blog-index-main,");

/** Erster Hex-Wert einer Variable bzw. alle Hex-Werte (Verläufe). */
const hexes = (vars: string, name: string): string[] => {
  const match = new RegExp(`${name}:([^;]+);`).exec(vars);
  expect(match, `${name} fehlt`).not.toBeNull();
  return match?.[1]?.match(/#[0-9a-f]{6}/gi) ?? [];
};
const value = (theme: string, name: string): string[] => {
  const own = new RegExp(`${name}:`).test(theme) ? theme : light;
  return hexes(own, name);
};

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
};

describe('splitArticleHead', () => {
  it('trennt Titel und Meta-Zeile vom Rumpf', () => {
    const html = '<h1>T</h1>\n\n<div class="blog-meta">\n  <span>M</span>\n</div>\n\n<p>Text</p>\n';
    expect(splitArticleHead(html)).toEqual({
      head: '<h1>T</h1>\n\n<div class="blog-meta">\n  <span>M</span>\n</div>',
      body: '<p>Text</p>\n',
    });
  });

  it('lässt Artikel ohne diesen Kopf unverändert', () => {
    const html = '<p>Ohne Titel</p><h1>Später</h1>';
    expect(splitArticleHead(html)).toEqual({ head: '', body: html });
  });
});

describe('Blog-Konsole: Kontraste (WCAG 2.1 AA)', () => {
  const themes = { hell: light, dunkel: dark } as const;
  const TEXT: ReadonlyArray<[string, string]> = [
    ['--eq-console-text', '--eq-screen-bg'],
    ['--eq-console-text', '--eq-lcd-bg'],
    ['--eq-console-muted', '--eq-screen-bg'],
    ['--eq-console-muted', '--eq-lcd-bg'],
    ['--eq-console-gold', '--eq-screen-bg'],
    ['--eq-console-gold', '--eq-lcd-bg'],
    ['--eq-link', '--eq-screen-bg'],
    ['--eq-link', '--eq-lcd-bg'],
  ];

  it.each(Object.entries(themes))('%s: Text auf Modul und Anzeige mindestens 4.5:1', (_, theme) => {
    const failures = TEXT.flatMap(([fg, bg]) =>
      value(theme, bg).flatMap((stop) => {
        const ratio = contrast(value(theme, fg)[0] ?? '', stop);
        return ratio >= 4.5 ? [] : [`${fg} auf ${bg} ${stop}: ${ratio.toFixed(2)}`];
      }),
    );
    expect(failures).toEqual([]);
  });

  // Goldknöpfe nutzen die gemeinsamen Button-Tokens (tokens.json › Buttons (Gold));
  // deren Kontraste je Goldstufe und Theme prüft tests/unit/tokens.spec.ts.
  it('Goldknöpfe verweisen auf die Website-Tokens der gefüllten Buttons', () => {
    expect(light).toContain('--eq-knob-face: var(--btn-gold-bg);');
    expect(light).toContain('--eq-knob-face-hover: var(--btn-gold-bg-hover);');
    expect(light).toContain('--eq-knob-border: var(--btn-gold-border);');
    expect(light).toContain('--eq-on-knob: var(--btn-gold-text);');
    expect(light).toContain('--eq-on-knob-contour: var(--btn-gold-contour);');
    expect(light).toContain('--eq-on-knob-icon: var(--btn-gold-icon-contour);');
    // Dunkel kommt allein aus den Tokens (dunkle Schrift, keine Kontur), keine Sonderwerte.
    expect(dark).not.toMatch(/--eq-(knob-face|knob-border|on-knob)[a-z-]*:/);
  });
});

describe('Blog: „Startseite“ der Brotkrumen-Zeile', () => {
  const index = read('../../src/components/pages/BlogIndexPage.astro');
  const home = (file: string): string | undefined =>
    /^home: (.+)$/m.exec(read(`../../src/content/blog/${file}`).split('---')[1] ?? '')?.[1];

  it('führt in Übersicht und Artikeln standardmässig zur Website-Startseite', () => {
    expect(index).toContain('<a href={HOME_PATH[lang]}>{HOME_LABEL[lang]}</a>');
    expect(layout).toContain('const homeHref = home ?? HOME_PATH[lang]');
    expect(layout).toContain('<a href={homeHref}>{homeLabel}</a>');
    expect(home('de/audio-normalisieren.html')).toBeUndefined();
  });

  it('führt im Artikel des Audio Konverters zu dessen Landingpage', () => {
    expect(home('de/audiodatei-format-aendern.html')).toBe('/audiokonverter/');
    expect(home('en/change-audio-file-format.html')).toBe('/audiokonverter/?lang=en');
  });
});

describe('Blog-Artikel im Konsolen-Look', () => {
  /** Deklarationen der ersten Regel mit genau diesem Selektor im Layout. */
  const rule = (selector: string): string => {
    const start = layoutCss.indexOf(`\n    ${selector} {`);
    expect(start, `Regel ${selector} fehlt`).toBeGreaterThan(-1);
    return layoutCss.slice(start, layoutCss.indexOf('}', start));
  };

  it('bindet die gemeinsamen Konsolen-Werte ein', () => {
    expect(layout).toContain("import '../styles/blog-console.css'");
  });

  it('zeichnet Gerät, Metallplatte, Bildschirm und Anzeigen', () => {
    expect(rule('.blog-article')).toContain('var(--eq-console-bg)');
    expect(rule('.blog-article-plate')).toContain('var(--eq-metal-plate)');
    expect(rule('.blog-article-screen')).toContain('var(--eq-screen-bg)');
    expect(rule('.blog-table-wrap')).toContain('var(--eq-lcd-bg)');
    expect(rule('.tip-box')).toContain('var(--eq-lcd-bg)');
    expect(rule('.blog-cta')).toContain('var(--eq-metal-plate)');
    expect(layout).toMatch(/<header class="blog-article-plate">\s*<slot name="head" \/>/);
  });

  it('macht alle Buttons zu Goldknöpfen mit Kontur', () => {
    const knob = rule(
      '.blog-article .blog-cta-inline a,\n    .blog-article .blog-cta-btn,\n    .blog-back-btn',
    );
    expect(knob).toContain('background: var(--eq-knob-face)');
    expect(knob).toContain('color: var(--eq-on-knob)');
    expect(knob).toContain('text-shadow: var(--eq-on-knob-contour)');
    expect(rule('.steps li::before')).toContain('text-shadow: var(--eq-on-knob-contour)');
    expect(rule('.blog-back-btn svg')).toContain('filter: var(--eq-on-knob-icon)');
  });

  it('kommt ohne Weichzeichner, feste Artikelfarben und andere Schriftstärken aus', () => {
    const ownRules = layoutCss.slice(0, layoutCss.indexOf('/* Lightbox'));
    const rest = layoutCss.slice(layoutCss.indexOf('/* Autor'));
    expect(layoutCss).not.toMatch(/backdrop-filter|blur\(/);
    // Farben nur über --eq-* (Fallbacks der Seiten-Tokens im Breadcrumb ausgenommen)
    const withoutFallbacks = `${ownRules}${rest}`.replace(/var\(--[\w-]+, #[0-9a-f]{6}\)/gi, '');
    expect(withoutFallbacks).not.toMatch(/rgba?\(|#[0-9a-f]{3,6}\b/i);
    expect(layoutCss.match(/font-weight: (\d+)/g)?.every((w) => w.endsWith('400'))).toBe(true);
  });
});
