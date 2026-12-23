import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hasYoutubeVideo } from '../../src/content/blogVideo';
import { BLOG_INDEX } from '../../src/i18n/blog-index';

// Beiträge mit eingebettetem YouTube-Video tragen die Kennzeichnung „Video-Tutorial“:
// in der Übersicht automatisch (hasYoutubeVideo), im Artikel als zweite Anzeige in .blog-meta.
const LABEL = { de: 'Video-Tutorial', en: 'Video tutorial' } as const;
const dir = (lang: 'de' | 'en') => new URL(`../../src/content/blog/${lang}/`, import.meta.url);

describe('Kennzeichnung Video-Tutorial', () => {
  it('erkennt eingebettete Videos nur an data-youtube-id', () => {
    expect(hasYoutubeVideo('<div class="blog-video-frame" data-youtube-id="abc123"></div>')).toBe(true);
    expect(hasYoutubeVideo('<p>Ein Video über YouTube</p>')).toBe(false);
    expect(hasYoutubeVideo('<div data-youtube-id=""></div>')).toBe(false);
    expect(hasYoutubeVideo(undefined)).toBe(false);
  });

  it('nutzt dieselben Bezeichnungen in der Übersicht', () => {
    expect(BLOG_INDEX.de.videoTutorial).toBe(LABEL.de);
    expect(BLOG_INDEX.en.videoTutorial).toBe(LABEL.en);
  });

  for (const lang of ['de', 'en'] as const) {
    it(`${lang}: genau die Artikel mit Video zeigen die Anzeige im Kopf`, () => {
      const files = readdirSync(dir(lang)).filter((f) => f.endsWith('.html'));
      let withVideo = 0;
      for (const file of files) {
        const html = readFileSync(new URL(file, dir(lang)), 'utf8');
        const meta = html.match(/<div class="blog-meta">[\s\S]*?<\/div>/)?.[0] ?? '';
        const badge = `<span class="blog-meta-badge blog-meta-video">${LABEL[lang]}</span>`;
        if (hasYoutubeVideo(html)) {
          withVideo++;
          expect(meta, file).toContain(badge);
        } else {
          expect(html, file).not.toContain('blog-meta-video');
        }
      }
      expect(withVideo).toBeGreaterThan(0);
    });
  }
});
