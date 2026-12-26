// @vitest-environment happy-dom
/**
 * Englische SSI-Partials (partials/nav.en.html, footer.en.html): Der Build erzeugt sie
 * aus den deutschen Quellen, nginx liefert sie bei ?lang=en aus. Crawler ohne JavaScript
 * sollen auf englischen Tool-Seiten keine deutsche Navigation mehr sehen.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildFooterEn, buildNavEn, readTranslations } from '../../partials-en-integration';

const navDe = readFileSync(resolve('public/partials/nav.html'), 'utf-8');
const footerDe = readFileSync(resolve('public/partials/footer.html'), 'utf-8');
const navEn = buildNavEn(navDe);
const footerEn = buildFooterEn(footerDe);

/** Nur das Markup ohne <style>/<script>. */
function markup(html: string): string {
  return html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
}

/** Partial ins Dokument setzen und sein letztes Inline-Script ausführen (wie im Browser). */
function mount(html: string, locale: string | null): void {
  if (locale) localStorage.setItem('locale', locale);
  document.body.innerHTML = markup(html);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  new Function(scripts.pop()![1]!)();
}

afterEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('lang');
});

describe('nav.en.html (erzeugt)', () => {
  it('enthält jede englische Bezeichnung und keine deutsche', () => {
    const de = readTranslations(navDe, 'NAV_TRANSLATIONS', 'de');
    const en = readTranslations(navDe, 'NAV_TRANSLATIONS');
    const html = markup(navEn);
    for (const [key, label] of Object.entries(en)) {
      if (key.startsWith('nav.')) expect(html, key).toContain(`>${label}<`);
      if (de[key] !== label) expect(html, `${key} deutsch`).not.toContain(`>${de[key]}<`);
    }
    expect(html).toContain('aria-label="Main navigation"');
    expect(html).toContain('aria-label="Open menu"');
    expect(html).not.toMatch(
      /aria-label="(Hauptnavigation|Menü öffnen|Theme wechseln|Sprache wählen)"/,
    );
  });

  it('verlinkt englische Seiten (/en/ oder ?lang=en)', () => {
    const hrefs = [...markup(navEn).matchAll(/href="(https:\/\/kodinitools\.com\/[^"]*)"/g)].map(
      (m) => m[1]!,
    );
    expect(hrefs.length).toBeGreaterThan(20);
    for (const href of hrefs)
      expect(href).toMatch(/^https:\/\/kodinitools\.com\/(en\/.*|.*\?lang=en)$/);
    expect(hrefs).toContain('https://kodinitools.com/en/');
    expect(hrefs).toContain('https://kodinitools.com/en/blog/');
    expect(hrefs).toContain('https://kodinitools.com/mp3konverter/?lang=en');
  });

  it('bleibt ohne gespeicherte Sprache englisch (Crawler)', () => {
    mount(navEn, null);
    expect(document.querySelector('[data-i18n="nav.audioCutter"]')!.textContent).toBe(
      'Audio Cutter',
    );
    expect(document.documentElement.getAttribute('lang')).toBe('en');
    expect(document.querySelector('.global-nav')!.getAttribute('aria-label')).toBe(
      'Main navigation',
    );
  });

  it('folgt einer gespeicherten Sprache (Sprachwahl des Nutzers)', () => {
    mount(navEn, 'de');
    expect(document.querySelector('[data-i18n="nav.audioCutter"]')!.textContent).toBe(
      'Audio-Schneider',
    );
    expect(document.querySelector('[data-i18n="nav.mp3Converter"]')!.getAttribute('href')).toBe(
      'https://kodinitools.com/mp3konverter/',
    );
  });
});

describe('nav.html (deutsche Quelle) zur Laufzeit', () => {
  it('bleibt ohne gespeicherte Sprache deutsch mit deutschen Links', () => {
    mount(navDe, null);
    expect(document.querySelector('[data-i18n="nav.audioCutter"]')!.textContent).toBe(
      'Audio-Schneider',
    );
    expect(document.querySelector('.global-nav-brand')!.getAttribute('href')).toBe(
      'https://kodinitools.com/',
    );
    expect(document.querySelector('[data-i18n="nav.pdfEditor"]')!.getAttribute('href')).toBe(
      'https://kodinitools.com/pdf-editor/',
    );
  });

  it('setzt bei gespeichertem Englisch englische Links', () => {
    mount(navDe, 'en');
    expect(document.querySelector('[data-i18n="nav.mp3Converter"]')!.getAttribute('href')).toBe(
      'https://kodinitools.com/mp3konverter/?lang=en',
    );
    expect(document.querySelector('.global-nav-brand')!.getAttribute('href')).toBe(
      'https://kodinitools.com/en/',
    );
  });
});

describe('footer.en.html (erzeugt)', () => {
  it('ist englisch mit englischen Links und lädt den Hilfe-Chat genau einmal', () => {
    const html = markup(footerEn);
    expect(html).toContain('>Privacy Policy<');
    expect(html).toContain('href="https://kodinitools.com/en/legal-notice/"');
    expect(html).toContain('href="https://kodinitools.com/datenschutz/?lang=en"');
    expect(html).toContain('href="https://kodinitools.com/kontaktformular/?lang=en"');
    expect(html).toContain('href="https://kodinitools.com/en/donate/"');
    expect(html).toContain('>Donate<');
    expect(html).not.toMatch(/>(Datenschutz|Impressum|Kontakt|Spenden)</);
    expect(footerEn.match(/\/chat-widget\/kodini-chat\.js/g)).toHaveLength(1);
  });

  it('bleibt ohne gespeicherte Sprache englisch', () => {
    mount(footerEn, null);
    expect(document.querySelector('[data-i18n="footer.imprint"]')!.textContent).toBe(
      'Legal Notice',
    );
  });

  it('deutscher Footer verlinkt bei Englisch die englischen Seiten', () => {
    mount(footerDe, 'en');
    expect(document.querySelector('[data-i18n="footer.contact"]')!.getAttribute('href')).toBe(
      'https://kodinitools.com/kontaktformular/?lang=en',
    );
  });
});

describe('Spenden-Link im Footer', () => {
  it('steht im Partial für die Tools und folgt der Sprache', () => {
    expect(markup(footerDe)).toMatch(/href="https:\/\/kodinitools\.com\/spenden\/"[^>]*>Spenden</);
    mount(footerDe, 'en');
    const link = document.querySelector('[data-i18n="footer.donate"]')!;
    expect(link.textContent).toBe('Donate');
    expect(link.getAttribute('href')).toBe('https://kodinitools.com/en/donate/');
  });

  it('steht auch im Footer der Home-Seiten', () => {
    const footer = readFileSync(resolve('src/components/SiteFooter.astro'), 'utf-8');
    expect(footer).toContain('href={DONATE_PATH[lang]}');
  });
});

describe('Erzeugung schlägt laut fehl', () => {
  it('bei fehlender englischer Übersetzung', () => {
    const broken = navDe.replace("'nav.pdfEditor': 'PDF Editor',", '');
    expect(() => buildNavEn(broken)).toThrow(/nav\.pdfEditor/);
  });
});
