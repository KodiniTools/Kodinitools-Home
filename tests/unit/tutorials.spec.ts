/**
 * Seite „Tutorials“ (/tutorials/, /en/tutorials/): zeigt alle Videos der Website aus /videos/.
 * Neues Video in einem Blogartikel oder auf der Startseite, aber nicht in tutorials.ts? Dann schlägt das hier fehl.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  TUTORIALS,
  TUTORIAL_POSTER_WIDTHS,
  tutorialPoster,
  subtitleUrl,
  videoUrl,
} from '../../src/content/tutorials';
import { TUTORIALS_PAGE, TUTORIALS_PATH } from '../../src/i18n/tutorials';
import { NAV_PAGES, navPagePairs } from '../../src/content/navigation';
import { LANGS } from '../../src/i18n/lang';

const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');
const ids = TUTORIALS.flatMap((t) => t.youtubeId ?? []);

/** Alle Video-IDs, die irgendwo auf der Website eingebettet sind. */
function embeddedIds(): Set<string> {
  const found = new Set<string>();
  for (const lang of LANGS) {
    const dir = resolve(root, 'src/content/blog', lang);
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.html'))) {
      for (const m of read(`src/content/blog/${lang}/${file}`).matchAll(
        /data-youtube-id="([^"]+)"/g,
      )) {
        found.add(m[1]);
      }
    }
  }
  const home = read('src/components/ModernHome.astro').match(/const VIDEO_ID = '([^']+)'/);
  if (home) found.add(home[1]);
  return found;
}

describe('Tutorials-Daten', () => {
  it('enthält jedes Video der Website genau einmal', () => {
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of embeddedIds())
      expect(ids, `Video ${id} fehlt in src/content/tutorials.ts`).toContain(id);
  });

  it.each(TUTORIALS.map((t) => [t.video, t] as const))(
    '%s hat Texte, Bilder und gültige Links',
    (_video, t) => {
      for (const lang of LANGS) {
        expect(t.title[lang].trim()).not.toBe('');
        expect(t.summary[lang].trim()).not.toBe('');
        expect(t.target.label[lang].trim()).not.toBe('');
        expect(t.target.href[lang]).toMatch(/^\/.*\/$|^\/$/);
        for (const w of TUTORIAL_POSTER_WIDTHS) {
          expect(existsSync(resolve(root, 'public', tutorialPoster(t, lang, w).slice(1)))).toBe(
            true,
          );
        }
        if (t.article) {
          expect(
            existsSync(resolve(root, 'src/content/blog', lang, `${t.article[lang]}.html`)),
          ).toBe(true);
          // Der Artikel bettet dasselbe Video ein (sobald es auf YouTube steht).
          if (t.youtubeId) {
            expect(read(`src/content/blog/${lang}/${t.article[lang]}.html`)).toContain(
              `data-youtube-id="${t.youtubeId}"`,
            );
          }
        }
      }
    },
  );

  it('verlinkt Beiträge in Tools je Sprache (articlePath statt article)', () => {
    const external = TUTORIALS.filter((t) => t.articlePath);
    expect(external.map((t) => t.youtubeId)).toContain('s0JyfQJR3NA');
    for (const t of external) {
      expect(t.article).toBeUndefined();
      expect(t.articlePath?.de).toMatch(/^\/[^?]+$/);
      expect(t.articlePath?.en).toBe(`${t.articlePath?.de}?lang=en`);
    }
  });

  it('hat genau ein festes Video oben (Vorstellung)', () => {
    expect(TUTORIALS.filter((t) => t.featured).map((t) => t.youtubeId)).toEqual(['cGShny9WY0o']);
  });

  it('hat für jedes Video eine eigene Datei in /videos/', () => {
    expect(new Set(TUTORIALS.map((t) => t.video)).size).toBe(TUTORIALS.length);
    for (const t of TUTORIALS) {
      expect(videoUrl(t)).toMatch(/^\/videos\/[a-z0-9-]+\.mp4$/);
      expect(subtitleUrl(t)).toBe(t.subtitles ? `/videos/${t.video}.en.vtt` : undefined);
    }
  });
});

describe('Tutorials-Seite', () => {
  it('liegt unter /tutorials/ und /en/tutorials/ und steht in der Navigation', () => {
    expect(TUTORIALS_PATH).toEqual({ de: '/tutorials/', en: '/en/tutorials/' });
    const page = NAV_PAGES.find((p) => p.key === 'nav.tutorials');
    expect(page?.path).toEqual(TUTORIALS_PATH);
    expect(page?.homeOnly).toBeFalsy();
    expect(navPagePairs()['/tutorials/']).toBe('/en/tutorials/');
    const keys = NAV_PAGES.map((p) => p.key);
    expect(keys.indexOf('nav.tutorials')).toBe(keys.indexOf('nav.blog') + 1);
  });

  it('steht im SSI-Partial der Tool-Seiten (DE/EN)', () => {
    const partial = read('public/partials/nav.html');
    expect(partial).toContain('data-href-de="https://kodinitools.com/tutorials/"');
    expect(partial).toContain('data-href-en="https://kodinitools.com/en/tutorials/"');
  });

  it('steht in Kopf und Fußzeile der Startseite', () => {
    const home = read('src/components/ModernHome.astro');
    expect(home.match(/href=\{tutorialsHref\}/g)).toHaveLength(2);
  });

  it('lädt ohne Klick kein Video und bindet nichts von YouTube ein', () => {
    const page = read('src/components/pages/TutorialsPage.astro');
    expect(page).not.toMatch(/<iframe|<video|youtube\.com|youtube-nocookie|youtu\.be/);
    expect(page).toContain('event.preventDefault()');
    expect(page).toContain('href={v.url}');
    // Das Video entsteht per Skript: ohne :global greift die Größenregel nicht.
    expect(page).toContain('.tut-frame :global(video)');
  });

  it('führt am Seitenende mit „Nach oben“ an den Seitenanfang (DE/EN)', () => {
    const page = read('src/components/pages/TutorialsPage.astro');
    expect(page).toMatch(/<a href="#top" class="tut-back-btn kt-btn-gold">[\s\S]*?\{t\.toTop\}/);
    expect(TUTORIALS_PAGE.de.toTop).toBe('Nach oben');
    expect(TUTORIALS_PAGE.en.toTop).toBe('Back to top');
  });

  it('hat eigene Titel und Beschreibungen je Sprache', () => {
    expect(TUTORIALS_PAGE.de.title).not.toBe(TUTORIALS_PAGE.en.title);
    for (const lang of LANGS) {
      expect(TUTORIALS_PAGE[lang].title.length).toBeLessThanOrEqual(70);
      expect(TUTORIALS_PAGE[lang].description.length).toBeLessThanOrEqual(200);
    }
  });
});
