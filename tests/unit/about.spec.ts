/**
 * „Über mich“: Texte in beiden Sprachen vollständig, Pfade stabil,
 * und das Porträt liegt mit den angegebenen Massen in public/.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ABOUT_CAPTION,
  ABOUT_LOGO,
  ABOUT_NEXT_HREF,
  ABOUT_PAGE,
  ABOUT_PATH,
  ABOUT_PHOTO,
} from '../../src/i18n/about';
import { NAV_PAGES, navPagePairs } from '../../src/content/navigation';
import { HOME_UI } from '../../src/i18n/home-ui';

describe('Über-mich-Texte', () => {
  it('haben in DE und EN dieselbe Struktur', () => {
    const { de, en } = ABOUT_PAGE;
    expect(Object.keys(en).sort()).toEqual(Object.keys(de).sort());
    expect(en.paragraphs).toHaveLength(de.paragraphs.length);
  });

  it('enthalten keine leeren Texte', () => {
    for (const page of Object.values(ABOUT_PAGE)) {
      for (const value of [
        page.title,
        page.description,
        page.breadcrumb,
        page.heading,
        page.photoAlt,
        page.back,
        ...page.paragraphs,
        page.contact.before,
        page.contact.link,
      ]) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('verwenden den geglätteten Wortlaut (DE und EN)', () => {
    const de = ABOUT_PAGE.de.paragraphs.join(' ');
    const en = ABOUT_PAGE.en.paragraphs.join(' ');
    expect(de).toContain('auf fremde Server ohne klare Datenschutzregeln hochladen');
    expect(de).toContain('kostenlosen, schlanken und datenschutzfreundlichen');
    expect(de).not.toContain('dubiose');
    expect(en).not.toContain('questionable');
  });

  it('enden mit einem Kontakt-Hinweis, der auf das Kontaktformular verlinkt', () => {
    expect(ABOUT_PAGE.de.contact.link).toBe('Kontaktformular');
    expect(ABOUT_PAGE.en.contact.link).toBe('contact form');
    const page = readFileSync(resolve('src/components/pages/AboutPage.astro'), 'utf8');
    expect(page).toContain('<a href={CONTACT_URL}>{t.contact.link}</a>');
  });

  it('bieten nächste Schritte zu Philosophie-Artikel, FAQ, Spenden und Kontakt', () => {
    for (const lang of ['de', 'en'] as const) {
      expect(ABOUT_PAGE[lang].next.map((n) => n.key)).toEqual([
        'philosophy',
        'faq',
        'donate',
        'contact',
      ]);
      for (const n of ABOUT_PAGE[lang].next) {
        expect(n.label.trim()).not.toBe('');
        expect(n.hint.trim()).not.toBe('');
      }
    }
    expect(ABOUT_NEXT_HREF.de).toEqual({
      philosophy: '/blog/schluss-mit-abo-wahnsinn/',
      faq: '/faq/',
      donate: '/spenden/',
      contact: 'https://kodinitools.com/kontaktformular/',
    });
    expect(ABOUT_NEXT_HREF.en).toEqual({
      philosophy: '/en/blog/end-of-subscription-madness/',
      faq: '/en/faq/',
      donate: '/en/donate/',
      contact: 'https://kodinitools.com/kontaktformular/',
    });
    // Der verlinkte Artikel existiert in beiden Sprachen.
    expect(existsSync(resolve('src/content/blog/de/schluss-mit-abo-wahnsinn.html'))).toBe(true);
    expect(existsSync(resolve('src/content/blog/en/end-of-subscription-madness.html'))).toBe(true);
  });

  it('liegen unter /ueber-mich/ und /en/about/', () => {
    expect(ABOUT_PATH).toEqual({ de: '/ueber-mich/', en: '/en/about/' });
  });

  it('nennen den Namen unter dem Porträt', () => {
    expect(ABOUT_CAPTION).toBe('Dinko Ramić');
  });

  it('verweisen auf ein vorhandenes, quadratisches Logo', () => {
    expect(existsSync(resolve('public', ABOUT_LOGO.src.slice(1)))).toBe(true);
    expect(ABOUT_LOGO.width).toBe(ABOUT_LOGO.height);
  });

  it('verweisen auf ein vorhandenes Porträt im Hochformat', () => {
    expect(existsSync(resolve('public', ABOUT_PHOTO.src.slice(1)))).toBe(true);
    expect(ABOUT_PHOTO.height).toBeGreaterThan(ABOUT_PHOTO.width);
  });
});

describe('Über-mich-Link in den Navigationen', () => {
  const read = (path: string) => readFileSync(resolve(path), 'utf8');

  it('steht in der Hero-Navigation des modernen Designs (DE und EN)', () => {
    expect(read('src/components/ModernHome.astro')).toContain('m.nav.about');
    expect(HOME_UI.de.modern.nav.about).toBe('Über mich');
    expect(HOME_UI.en.modern.nav.about).toBe('About');
  });

  it('steht in der globalen Navigation mit Sprachgegenstück', () => {
    const about = NAV_PAGES.find((page) => page.key === 'nav.about');
    expect(about?.path).toEqual({ de: '/ueber-mich/', en: '/en/about/' });
    expect(navPagePairs()['/ueber-mich/']).toBe('/en/about/');
    expect(read('src/components/GlobalNav.astro')).toContain('NAV_PAGES.map');
  });

  it('steht im Partial public/partials/nav.html mit Übersetzungen', () => {
    const partial = read('public/partials/nav.html');
    expect(partial).toContain('https://kodinitools.com/ueber-mich/');
    expect(partial).toContain('data-href-en="https://kodinitools.com/en/about/"');
    expect(partial).toContain("'nav.about': 'Über mich'");
    expect(partial).toContain("'nav.about': 'About'");
  });
});
